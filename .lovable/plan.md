## O que está acontecendo hoje

QUANDO EU FACO OPERACOES UMA EM SEGUIDA DA OUTRA NAO IMPORA QUAL SEJA....  (TSLA → SOL, depois BTC → SOL), o segundo modal some sozinho e o "recibo" da primeira operação aparece no meio da segunda conversa. Investiguei o fluxo em `src/hooks/useAlfredChat.ts`, `src/hooks/useAlfredModalExecution.ts` e `src/hooks/useAlfredOperationExecutor.ts` e a causa é uma condição de corrida no estado `confirmationData`:

1. Você clica "sim" → `confirmationData` (TSLA) é enviado ao executor. O modal fecha e o toast "Enviando à rede Solana…" aparece.
2. Enquanto a primeira transação ainda está confirmando (até 30–60s), você pede "btc também". O Alfred stream completa e chama `setConfirmationData({...BTC})` — o novo modal é agendado para renderizar.
3. A primeira transação finalmente confirma. O executor chama `confirmOperation(finalResult)`, que **sempre executa `setConfirmationData(null)` no fim** (linha 1076 de `useAlfredChat.ts`).
4. Esse `null` mata o `confirmationData` do BTC que acabou de ser criado → o modal do BTC nunca aparece, e a mensagem-recibo da TSLA cai logo após "Preparando sua operação…", parecendo estar ligada ao BTC.

Isso também explica por que o recibo "às vezes some": se você clica muito rápido em outra ação, o `confirmOperation` da primeira roda em cima do estado da segunda e a UI fica bagunçada.

Sobre o toast "Operação concluída" demorar: ele só é mostrado quando `execute()` retorna, que espera o poll de confirmação do Jupiter/serviço. O `onSignatureSent` já dispara antes, mas hoje ele é usado só para armar o timeout — dá para usá-lo para atualizar o toast imediatamente.

## O que vou implementar

### 1. Isolar cada operação com um `opId` (fim da race condition)

- Toda vez que `setConfirmationData` é chamado em `useAlfredChat.ts`, gerar/reaproveitar um `id` único (já existe hoje como `conf-...`) e passá-lo ao `runAlfredExecution`.
- `useAlfredModalExecution` guarda o `opId` da execução em curso e passa esse `opId` para `confirmOperation(result, opId)`.
- Em `confirmOperation`, só zerar `confirmationData` se `confirmationData?.id === opId`. Se o usuário já pediu outra coisa nesse meio-tempo, o novo modal fica intacto.

### 2. Serializar (uma fila leve) modais do Alfred

- Adicionar um `isExecutingRef` em `useAlfredChat` (ou expor `isExecuting` do modal execution).
- Se um novo `confirmation` chega enquanto outro ainda executa, guardá-lo num `pendingConfirmationRef` e só chamar `setConfirmationData` depois que o modal atual encerrar (via `confirmOperation`).
- Enquanto isso, adicionar uma mensagem inline curta no chat: "Termino sua operação anterior e já abro esse novo modal 👇" — evita a sensação de ter atropelado.

### 3. Recibo padronizado após QUALQUER operação (Alfred + telas manuais)

Hoje o "recibo bonito" só existe no fluxo do Alfred (`generateExtrato`), e as telas manuais (Staking, Liquidez manual, RWA, Emprestar, Swap direto) mostram apenas o toast do `useTransactionToast`.

- Extrair o `generateExtrato` para um util `src/utils/receipts/formatReceipt.ts` genérico que aceita `{ operation, tokens, amounts, txSignature }`.
- Criar um hook `useOperationReceipt()` que:
  - Mostra o toast de sucesso padrão (já temos).
  - Emite um evento global `whaile-operation-completed` com o objeto do recibo.
- Um listener global (novo componente `<OperationReceiptListener />` montado em `App.tsx`) escuta esse evento e mostra um toast rich (sonner com descrição e link Solscan) padronizado para todas as operações — swap manual, staking (clássico/premium), unstake, todos os tipos de liquidez (zap-in/add/remove), todos os tipos de renda real (USDY, syrupUSDC, PAXG), lending e Alfred.
- Integrar `useOperationReceipt` em:
  - `useAlfredModalExecution` (substitui/complementa o toast atual).
  - Fluxos manuais: `EarnStaking.tsx`, `LiquidityZapInDialog.tsx`, `RwaSection.tsx` (hooks Ondo/PAXG/syrup), `KaminoLendingTab.tsx`, e o swap manual da home.

### 4. Toast "Operação concluída" mais rápido

- Em `useAlfredModalExecution`, ao receber `onSignatureSent` mudar o toast de `"Enviando à rede Solana…"` para `"Confirmando na Solana — link já disponível"` com o link do Solscan **imediatamente**.
- Quando `execute()` resolver com sucesso, apenas trocar para "Operação concluída" (o link já está lá).
- Isso remove a impressão de atraso: o usuário vê progresso assim que a assinatura sai, e o "concluída" pinga assim que o executor confirma, sem esperar poll de saldo.
- Reduzir o poll de saldo pós-op de 3.5s → 1.5s no primeiro retry em `useAlfredOperationExecutor.ts` (já temos smartRefresh; só encurtar o primeiro atraso).

## Fora do escopo (não vou mexer)

- Regras de investimento mínimo de liquidez (R$ 80 / R$ 150) — já implementadas.
- Regras de fees / kill switch — já implementadas.
- Prompt do Alfred: só um pequeno ajuste avisando que ele pode encadear operações e que a Whaile enfileira — não muda tom nem regras existentes.

## Arquivos que serão tocados

```text
src/hooks/useAlfredChat.ts               (opId guard + queue)
src/hooks/useAlfredModalExecution.ts     (opId + toast progressivo)
src/hooks/useAlfredOperationExecutor.ts  (refresh 3.5s → 1.5s)
src/utils/receipts/formatReceipt.ts      (novo — util extraído)
src/hooks/useOperationReceipt.ts         (novo — hook + evento global)
src/components/OperationReceiptListener.tsx (novo — mount único)
src/App.tsx                              (monta o listener)
src/components/earn/EarnStaking.tsx
src/components/earn/LiquidityZapInDialog.tsx
src/components/earn/rwa/RwaSection.tsx (+ hooks Ondo/PAXG/syrup se preciso)
src/pages/lending/KaminoLendingTab.tsx
+ swap manual da home (arquivo a confirmar ao ler)
supabase/functions/alfred-chat/index.ts  (só nota curta no prompt sobre enfileiramento)
```

Confirma que posso seguir? Se quiser, posso restringir a Fase 1 só à correção da race (itens 1 e 2) e deixar padronização de recibos (item 3) para uma segunda etapa.