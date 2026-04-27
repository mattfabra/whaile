# Correções Alfred + Liquidez

Cinco frentes pequenas e independentes. Cada uma toca arquivos específicos sem mexer em escopo global.

---

## 1) Swap via Alfred — toast preso "Enviando à rede Solana"

**Causa**: em `AlfredChat.handleConfirm`, o `progressToastId` é capturado dentro do callback `handleSignatureSent` via `let progressToastId`. Quando o `executeSwap` faz `withTimeout(...)` e o timeout dispara antes da poll de confirmação terminar, ou quando `result.success === true` mas `txSignature` veio só do `onSignatureSent` e o serviço retornou OK por timeout (linha 380 de `jupiterService.ts`), o toast só é resolvido se cair no `if (progressToastId !== null)`. Hoje isso já existe, mas:

- Quando `executeSwap` lança timeout (`SWAP_TIMEOUT_MS = 90s`), a Promise rejeita, o `result.success = false`, mas a tx **já foi enviada** (signature já chegou no callback). Resultado: toast vira erro mesmo com tx sucedida na rede.
- Quando o `withTimeout` interno do hook expira, o polling do `jupiterService.executeSwap` continua rodando em background, e o toast permanece "loading" porque não há quem o feche.

**Correção** (`src/components/alfred/AlfredChat.tsx` + `src/hooks/useAlfredOperationExecutor.ts`):

- Em `useAlfredOperationExecutor.executeSwap`: remover o `withTimeout(jupiterService.executeSwap(...), SWAP_TIMEOUT_MS, ...)` ou aumentar para 150s. O `jupiterService` já tem polling interno de 60s + retorno gracioso. O timeout duplo está cortando antes do polling acabar.
- Em `AlfredChat.handleConfirm`: após `execute(...)`, se `progressToastId !== null` e o `result.success === false` mas o erro contém "demorou"/"timeout" e existe `txSignature` (precisa propagar), tratar como confirmação otimista (toast.success com link Solscan).
- Garantir que `txSignature` capturada via `onSignatureSent` seja propagada em `ExecutionResult` mesmo em caminho de erro: alterar `executeSwap` para guardar `lastSignature` numa ref local e incluí-la no retorno de erro.

**Resultado esperado**: toast sempre transiciona — sucesso, erro real, ou aviso "enviada, confirmação pendente" com link Solscan. Nunca fica preso.

---

## 2) Modal Alfred abre direto em "Processando..." na 2ª operação

**Causa**: em `AlfredConfirmationModal.tsx`, o estado `hasCompleted` (linha ~38) é setado como `true` no `handleConfirm` e nunca é resetado. Como o modal é renderizado condicionalmente em `AlfredChat` (`{confirmationData && <AlfredConfirmationModal ... />}`), ao abrir uma 2ª operação o React **reusa a mesma instância** se `confirmationData` apenas mudou de objeto (ou recria, mas o `isExecuting` prop pode estar sincronicamente true do `useAlfredOperationExecutor` se o hook ainda não resetou).

Na verdade `isExecuting` é resetado no `finally` de `execute()` — então o problema real é: o componente recebe `isExecuting=true` porque o React renderiza o novo modal antes do `setIsExecuting(false)` propagar, OU o `hasCompleted` permanece `true` entre operações.

**Correção** (`src/components/alfred/AlfredConfirmationModal.tsx`):

- Adicionar uma `key` única no `<AlfredConfirmationModal>` em `AlfredChat.tsx`: `key={confirmationData.summary + confirmationData.operation}` para forçar remount limpo a cada nova operação.
- Resetar `hasCompleted` e `timeoutReached` quando `data` muda (novo `useEffect` com dependência em `data.summary`).

**Resultado esperado**: cada nova operação abre o modal no estado limpo (botão "Confirmar" ativo, sem "Processando").

---

## 3) Liquidez via Alfred — adicionar e resgatar

Hoje `useAlfredOperationExecutor.executeLiquidez` (linha 427) só faz **adicionar** e usa heurística frágil (`amount/2` para `amountA/B`) sem cotação real. Não há suporte a resgate, nem listagem de posições ativas via chat.

**Correção em duas partes**:

### 3a) Edge function `alfred-chat` — ensinar Alfred sobre liquidez

Em `supabase/functions/alfred-chat/index.ts`, adicionar ao system prompt:
- Quando o usuário pedir para "adicionar liquidez no par X/Y com R$N", responder com JSON `confirmation_required` `operation: "liquidez"` contendo `details.poolKey`, `details.amountBRL`, `details.amountA`, `details.amountB`.
- Quando pedir "ver minhas posições de liquidez", listar a partir do snapshot `userAssets.positions.liquidity` (já existe no payload).
- Quando pedir "resgatar liquidez do par X/Y" ou "tirar tudo de X/Y", responder com `operation: "liquidez_resgate"` + `details.poolKey`.

### 3b) Executor — implementar resgate e melhorar adicionar

Em `src/hooks/useAlfredOperationExecutor.ts`:
- Refatorar `executeLiquidez` para receber `amountBRL`, fazer cotação SOL/token via Jupiter para dividir em `amountA`/`amountB` proporcionalmente ao preço atual do par (50/50 em valor).
- Adicionar `executeLiquidezResgate` que chama `removeLiquidityFromPool(signForMeteora, address, poolKey)` (mesmo serviço usado em `useMeteoraLiquidity`). Não precisa de hook React — basta importar `useSolanaSign` que já está disponível.
- Adicionar caso `'liquidez_resgate'` no `switch` do `execute()`.

Também garantir que o snapshot enviado ao Alfred (`useAlfredChat.ts` linha ~407) inclua `positions.liquidity` populado a partir de `usePositionsSnapshot`.

---

## 4) APY exibido em Liquidez — auditar

**Estado atual** (`src/services/solana/meteoraLiquidity.ts`):
- `fetchDexScreenerData` busca volume 24h e liquidez reais do DexScreener (linha 263).
- `fetchLiquidityPoolSingle` (linha 324) recalcula APY usando o `feeRate` real do Meteora SDK quando disponível: `dailyFees = volume24h * feeRate; apy = (dailyFees / tvl) * 365 * 100`.
- Fallback: 0.3% de fee se o SDK falhar.

**Conclusão**: o cálculo está correto (fórmula padrão de APR de DEX) e usa dados reais. Não é hardcoded. O label "estimado" no card já comunica a natureza variável.

**Verificação a fazer**: adicionar log de comparação SDK vs DexScreener e exibir um tooltip mais claro: "APR baseado em volume das últimas 24h". Sem mudança de fórmula.

**Rendimentos estimados (1 mês / 6 meses / 1 ano)**: localizar onde são exibidos (provavelmente em `LiquidityZapInDialog`) e confirmar que usam juros compostos diários: `principal * (1 + apy/365)^dias - principal`. Se hoje for `principal * apy * (dias/365)` (juros simples), corrigir para o composto, alinhando com o padrão `mem://features/earn/yield-simulation-standard`.

---

## 5) Rendimento acumulado real — usar fees do SDK

**Estado atual** (`src/components/earn/SolanaLiquidityPools.tsx` linha 83-88):

```ts
const earningsA = onChainPosition && userDeposit
  ? Math.max(0, onChainPosition.totalTokenA - userDeposit.totalA)
  : (onChainPosition?.feeA ?? 0);
```

**Problema**: prioriza a diferença `total atual - depositado`, que é **enganosa**: o saldo total varia com o preço do par (impermanent loss/gain), não só com fees ganhos. O SDK já retorna `feeA` e `feeB` reais (visto em `meteoraLiquidity.ts` linha 706-707).

**Correção** (`src/components/earn/SolanaLiquidityPools.tsx`):
- Trocar a lógica para **sempre** usar `onChainPosition.feeA / feeB` como rendimento acumulado:
  ```ts
  const earningsA = onChainPosition?.feeA ?? 0;
  const earningsB = onChainPosition?.feeB ?? 0;
  ```
- Manter um cálculo separado de "valor da posição agora vs aportado" como métrica auxiliar (impermanent loss), se necessário, mas não rotular como rendimento.

Mesmo ajuste em qualquer outro componente que exiba rendimento de liquidez (verificar `Posicoes.tsx`).

---

## Arquivos tocados (resumo)

- `src/components/alfred/AlfredChat.tsx` — key no modal, tratamento otimista de timeout
- `src/components/alfred/AlfredConfirmationModal.tsx` — reset de `hasCompleted` ao trocar `data`
- `src/hooks/useAlfredOperationExecutor.ts` — remover withTimeout duplo no swap, propagar signature em erro, adicionar `executeLiquidezResgate`, melhorar `executeLiquidez`
- `src/hooks/useAlfredChat.ts` — incluir `liquidity` no snapshot
- `supabase/functions/alfred-chat/index.ts` — instruções de liquidez no system prompt
- `src/components/earn/SolanaLiquidityPools.tsx` — usar `feeA/feeB` como rendimento acumulado
- `src/components/earn/Posicoes.tsx` — mesma correção de fees (se aplicável)
- `src/components/earn/LiquidityZapInDialog.tsx` — confirmar/corrigir simulação de rendimento composto

Sem mudanças de schema. Sem mudanças globais de UI.
