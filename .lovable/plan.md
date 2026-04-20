

## Minha opinião honesta

**Não recomendo eliminar o modal da Whaile.** Eliminar significaria perder coisas que o modal do Privy não mostra:

- **Taxa Whaile** (0,1% swap / 5% yield) com conversão em BRL — o Privy só mostra a tx bruta da Solana.
- **Resumo legível em PT-BR** ("Recebendo X SOL", "Taxa de câmbio", "Total em reais") — o Privy mostra instruções/programas crus.
- **Cotação fresca via Jupiter** obtida no clique de confirmar (política `confirmation-quote-policy`).
- **Aviso de risco** do "Pegar Emprestado" e contexto do Alfred.
- **Rastreio de fee no DB**, gravação de `transactions`, `pending_operations`, dispatch de `portfolio-updated`.

O Privy é uma tela genérica de assinatura — tirar a Whaile transformaria a UX numa experiência "carteira pura", não de plataforma.

## O problema real

O bug que você descreve **não é o modal existir** — é o modal travar em "Processando" depois que a tx já confirmou. Isso já aconteceu na sessão anterior (timeout de 90s, race entre `signAndSend` x confirmação RPC, e estado `isExecuting` que não reseta). É isso que precisa ser corrigido.

## Plano: corrigir o travamento (manter os 2 modais)

### 1. Detectar sucesso pelo signature, não pelo retorno da função
Em `TradingConfirmationDialog` e `useAlfredOperationExecutor`: assim que o Privy retornar a assinatura, **fechar o modal Whaile imediatamente** e mostrar toast "Confirmando na rede…". A confirmação on-chain continua em background, sem prender a UI.

### 2. Botão "Fechar" sempre disponível após assinatura
Se passar 15s sem retorno da rede, o botão "Cancelar" vira "Fechar" (não cancela a tx, só fecha o modal). Toast acompanha o status final via listener de `portfolio-updated`.

### 3. Reset garantido do estado `isExecuting`
- Adicionar `finally` que **sempre** zera `isExecuting`, `executionStep`, `timeoutReached`.
- Adicionar listener de `visibilitychange` — se o usuário voltar pra aba e a tx tem signature, fecha modal.
- Reduzir timeout de 90s → 30s.

### 4. Aplicar o mesmo padrão no Alfred
`AlfredConfirmationModal` tem o mesmo bug (`hasCompleted` + `isExecuting` podem desincronizar). Mesma correção: fechar no signature, não na confirmação RPC.

### 5. Toast de progresso em vez de modal travado
Sequência:
- Clicar Confirmar → modal Whaile mostra "Aguardando assinatura no Privy…"
- Privy abre, usuário assina → Privy fecha
- **Modal Whaile fecha imediatamente** + toast `"Enviando à rede Solana…"` (com spinner)
- Quando confirma → toast vira `"✅ Troca concluída"` com link Solscan
- Se falhar → toast de erro com botão "Tentar novamente"

### Arquivos a tocar
- `src/components/trading/quick-trade/TradingConfirmationDialog.tsx`
- `src/components/alfred/AlfredConfirmationModal.tsx`
- `src/hooks/useAlfredOperationExecutor.ts`
- `src/components/lending/LendingActionDialog.tsx` (mesmo padrão)
- novo helper `src/hooks/useTransactionToast.ts` para padronizar o toast de progresso

### Validação esperada
- Swap: clicar Confirmar → Privy assina → modal Whaile fecha em <1s → toast mostra progresso → toast final com link Solscan.
- Alfred: mesmo fluxo, sem travar em "Processando".
- Se Privy demorar/cancelar: modal Whaile reseta corretamente, botão Cancelar funciona.
- Nunca mais precisa recarregar a página.

### Alternativa (se você ainda quiser remover o modal Whaile)
Posso fazer um modo "expresso" só para usuários avançados em `Settings → Avançado → Pular tela de confirmação Whaile`, indo direto pro Privy. Mantém o padrão para iniciantes (público principal da plataforma) e dá controle pra quem quer velocidade. Diz se quer essa opção também.

