## Diagnóstico

Ao confirmar liquidez pelo Alfred, dois problemas se combinam:

1. **Fluxo em duplicidade.** O `AlfredLiquidityDialog` (modal read-only) hoje delega a execução para o `useAlfredOperationExecutor.executeLiquidez`, que chama `executeZapIn` **por fora** do hook `useMeteoraZapIn`. Como o modal só reage ao `progress` interno desse hook, o passo-a-passo (swap A, swap B, adicionar liquidez) nunca aparece.
2. **Modal fecha cedo demais.** O wrapper `useAlfredModalExecution` chama `dismissConfirmation()` logo depois de disparar o `execute`, então o modal some antes das assinaturas — o usuário só vê o toast e, se o passo final (`addLiquidityToPool`) falha ou é rejeitado, a única pista fica no toast (que passa despercebido).
3. **Divergência de persistência.** O caminho manual salva em `farming_deposits` com `pool: poolKey` (para o auto-compound reconhecer); o caminho Alfred salva como `pool: liq-{poolKey}`. Isso já é motivo suficiente pra a posição não aparecer nos mesmos grids que a manual, mesmo quando a liquidez entra.

## O que muda

**Objetivo:** o modal do Alfred vira o mesmo modal do fluxo manual, apenas com os campos travados (readOnly). A execução, a UI de progresso, a persistência e o comportamento de fechamento passam a ser idênticos ao do botão "Depositar" da tela Liquidez.

### 1. `src/components/earn/LiquidityZapInDialog.tsx`
- Manter `readOnly` e prefills, mas **remover a bifurcação `onExecute`** no `handleConfirm`. No modo read-only, o modal continua rodando `execute()` do `useMeteoraZapIn` — mesmo caminho da UI manual, mesmo `progress`, mesmo `persistAs` (com `autoCompound`), mesma retry de `addLiquidityToPool`.
- Manter o modal aberto durante toda a execução (já é o comportamento: `open` só fecha em `onSuccess`).

### 2. `src/components/alfred/AlfredLiquidityDialog.tsx`
- Deixar de passar `onExecute`. Trocar por `onSuccess` que notifica o Alfred (`onExecute(data)` original vira uma callback fina que só chama `confirmOperation` do chat com `{ success: true }`).
- Como agora o modal roda `useMeteoraZapIn.execute` internamente, ele fecha só depois do `addLiquidity` — que é o que o usuário pediu.

### 3. `src/hooks/useAlfredChat.ts` / `useAlfredOperationExecutor.ts`
- Marcar o caso `type === 'liquidez'` (adicionar) como "modal-own execution": o executor **não** roda `executeLiquidez` — o modal já executou. O executor só precisa retornar `{ success: true }` quando o modal reporta sucesso, para que o Alfred emita o comprovante no chat.
- Manter `executeLiquidez` intacto como fallback (se algum dia o modal não abrir, ex: WhatsApp — que já tem outro caminho).
- Isso remove a necessidade de dismiss antecipado: para operações "modal-own", o wrapper `useAlfredModalExecution` não é usado; o modal fica aberto até `onSuccess`+`onClose`.

### 4. Alinhamento de persistência
- Confirmar que o caminho unificado grava `farming_deposits` como `pool: poolKey` (sem prefixo `liq-`) com `autoCompound: true` por default — igual ao fluxo manual — para que a posição apareça em "Minhas Posições de Liquidez", "Posições Ativas" e na aba Posições do /earn logo após o depósito.

## Resultado esperado

- Ao confirmar no modal do Alfred, aparece o painel "Andamento da operação" com três linhas:
  1. Convertendo para USDT (assinatura Privy)
  2. Convertendo para USDC (assinatura Privy)
  3. Depositando na liquidez (assinatura Privy)
- Cada passo mostra spinner → check à medida que assina.
- O modal só fecha depois que o `addLiquidityToPool` retorna sucesso.
- Se `addLiquidityToPool` falha após os swaps, a linha 3 mostra ícone de erro e o modal fica aberto com a mensagem — o usuário sabe exatamente onde parou.
- A posição aparece imediatamente em todos os grids (Liquidez, Posições Ativas, /earn Posições), sem depender do refresh manual.

## Escopo

Somente adicionar liquidez via Alfred. Sem tocar em: staking, farming, RWA, emprestar, resgates, ou o fluxo manual da tela Liquidez (que continua funcionando exatamente como hoje).
