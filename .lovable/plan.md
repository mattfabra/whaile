# Correções prioritárias — Whaile DEX

Seis frentes coordenadas para resolver os sintomas de produção. Mudanças isoladas por arquivo, sem novas tabelas, sem mudanças globais de UI.

---

## 1) Posição de liquidez não some após resgate

**Sintoma**: depois do resgate confirmado, o card continua em "Posições" e "Minha Liquidez" até recarregar.

**Causa raiz**:
- `useMeteoraLiquidity.withdraw` já zera o estado local imediatamente, mas **dispara `loadUserDeposits()` em background** (linha 529).
- `loadUserDeposits` chama `discoverPositionsWithFallback` que faz `getPositionsByUserAndLbPair` on-chain. A propagação RPC do `removeLiquidity` (com `shouldClaimAndClose: true`) leva alguns segundos. Se o re-fetch acontece antes do close propagar, ele descobre a posição "vazia mas ainda existente", **re-insere** no `farming_deposits` (linhas 291–303) e re-popula `onChainPositions`.
- O `Posicoes.tsx` ainda mantém `onChainPositionsRef` (linhas 74–86) que **nunca é zerado** quando uma posição some — o ref é "additive only".

**Correção**:
1. **`src/hooks/useMeteoraLiquidity.ts`**:
   - Adicionar `Set<LiquidityPoolKey>` `recentlyWithdrawnRef` que segura uma pool por 60 s após o withdraw.
   - Em `discoverPositionsWithFallback` e `loadOnChainPositions`, **filtrar** pools presentes nesse set — não re-hidratar.
   - Em `loadUserDeposits`, ao decidir hidratar uma posição "missing" via insert no Supabase, pular se está em `recentlyWithdrawnRef`.
   - Atrasar o `loadUserDeposits()` em background do withdraw para 8 s (em vez de imediato), dando tempo ao SDK fechar de fato.
2. **`src/components/earn/Posicoes.tsx`**:
   - Quando `liquidity.userDeposits` ou `liquidity.onChainPositions` perde uma chave que estava no ref, **remover do ref também**, em vez de só mesclar. Trocar a lógica "additive only" por "sync com upstream + fallback apenas durante isDiscovering".
3. **`src/components/earn/SolanaLiquidityPools.tsx`**: nada a alterar — já usa `onChainPositions` direto.

---

## 2) JitoSOL não aparece em "Posições" nem na seção Premium do EarnStaking

**Sintoma**: console mostra `[jitoStaking] Found jitoSOL balance: 0.007848748`, mas o card "Rendimento Premium" nunca aparece, sem botão Resgatar.

**Causa raiz**:
- `useSolanaStaking` é instanciado de forma independente em `Posicoes.tsx` (linha 50) e em `EarnStaking.tsx` — duas cópias de estado.
- O `useEffect(refreshBalances, [refreshBalances])` na cópia do Posicoes depende de `readType` que depende de `contextJitoBalance`. Em mobile, o `tokens` do `UnifiedWalletContext` chega depois da primeira renderização e o efeito **dispara antes** de `tokens` popular. Quando `contextJitoBalance` muda de 0 para 0.0078, o callback re-cria; mas há uma race em que o `safetyTimer` de 8 s já zerou `isLoading` e nenhum re-render reconcilia com o valor on-chain.
- Pior: o threshold `staking.premiumBalance > 1e-6 || staking.premiumSolEquivalent > 1e-6` pode ficar em zero porque o `setBalances` só é chamado **dentro de `refreshType`**, e se o refresh falhou silenciosamente (RPC 429, timeout no `getExchangeRate`), o estado fica com os defaults `{premiumBalance: 0, premiumSolEquivalent: 0}`.

**Correção** (`src/hooks/useSolanaStaking.ts`):
1. Adicionar **fallback otimista**: dentro de `readType`, quando `contextBalance > 0` mas o RPC falhou ou retornou 0, ainda assim retornar `tokenBalance = contextBalance` e `solEquivalent = contextBalance * fallbackRate`. Hoje o `Math.max(contextBalance, rpc.tokenBalance)` já faz isso, mas o problema é que `getBalance` retorna `{tokenBalance: 0, solEquivalent: 0}` no `.catch` — confirmar esse caminho e adicionar logs.
2. Disparar `refreshBalances()` **uma vez extra** quando `tokens.length` muda de 0 para >0. Adicionar `useEffect` separado: `useEffect(() => { if (contextJitoBalance > 0 || contextBsolBalance > 0) refreshBalances(); }, [contextJitoBalance, contextBsolBalance, refreshBalances])`.
3. Remover a dependência implícita de "tudo passa por `readType`": calcular um `derivedPremium` direto de `contextJitoBalance` e expô-lo como fallback se `balances.premiumBalance === 0`.

---

## 3) Swap inconsistente em operações sequenciais (segunda assinatura não envia)

**Sintoma**: 1ª swap funciona; 2ª swap o usuário assina mas nada vai para a rede.

**Causa raiz**:
- `useJupiterSwap.executeSwap` é estável via `useCallback([quote, solanaAddress, signVersionedTx])`. Após o 1º swap, `setQuote(null)` é chamado (linha 158), então `executeSwap` re-renderiza com `quote=null`. Se o usuário pede a 2ª cotação, o `quote` muda e o callback se re-cria — OK.
- **Problema real**: `TradingConfirmationDialog` **não usa** `useJupiterSwap` — ele chama `jupiterService.executeSwap` direto e captura `signTransaction` via closure (`signVersionedTx` do `useSolanaSign`). Entre operações, o `useSignTransaction` do Privy retorna a mesma referência mas o `wallets` array pode ter sido invalidado/recriado, deixando a closure de `findWallet` apontando para um wallet "morto".
- `QuickTrade.tsx` linha 96: `setTradeDetails(null)` ocorre 300 ms depois, e durante essa janela o `<TradingConfirmationDialog>` **continua montado** (`tradeDetails && <Dialog open={isConfirmDialogOpen}/>`). A 2ª trade abre antes do unmount, herdando refs/timers velhos (`forceCloseTimerRef`, `timeoutRef`).

**Correção**:
1. **`src/components/trading/QuickTrade.tsx`**: trocar a chave do dialog para forçar remount entre operações. Renderizar como `<TradingConfirmationDialog key={tradeDetails ? `${tradeDetails.fromCrypto}-${tradeDetails.toCrypto}-${Date.now()}` : 'idle'} ... />` quando uma nova `handleConfirmTrade` é chamada.
2. **`src/components/trading/quick-trade/TradingConfirmationDialog.tsx`**:
   - No `handleConfirm`, **antes** de chamar `jupiterService.executeSwap`, validar `typeof signTransaction === 'function'` e garantir que `walletAddress` ainda é o mesmo da `useSolanaSign().findWallet()`. Se diverge, abortar com `toast.error("Carteira foi reconectada — toque em Confirmar de novo")`.
   - No `useEffect [open]`, quando `open=false`, **limpar todos os refs** (`timeoutRef`, `forceCloseTimerRef`) explicitamente, não só no unmount.
   - Garantir que `progressToastId` é descartado no `finally` se ainda estiver pendurado: `if (progressToastId !== null && !modalClosed) txToast.dismiss(progressToastId)`.
3. **`src/services/solana/jupiterService.ts`**: o `connection` é singleton (linha 139). Para cada `executeSwap`, **buscar `getLatestBlockhash` fresh antes de `sendRawTransaction`** — atualmente o blockhash vem embutido no `swapTransaction` do Jupiter, mas se a 1ª swap demorou, o 2º request pode receber um blockhash que já está expirando. Adicionar log do `blockhash` recebido e dispensar reuse.

---

## 4) Toast "Enviando à rede Solana" não desaparece após sucesso

**Sintoma**: o toast de progresso fica preso na tela.

**Causa raiz**:
- Em `TradingConfirmationDialog.handleConfirm`, o `progressToastId` é setado dentro do callback `onSignatureSent` (linha 118). Se `executeSwap` confirma a tx **antes** do `onSignatureSent` rodar (caso raro de confirmação ultra-rápida) ou se o callback joga erro, `progressToastId` permanece `null` na branch de sucesso e o toast original nunca é fechado.
- Pior: se `jupiterService.executeSwap` retorna `{success:true}` no caminho de "Confirmation timeout" (linha 380–384), `txToast.confirm` é chamado, mas o **toast de "Enviando à rede" criado em `onSignatureSent` é fechado** corretamente. Porém, em outros fluxos (Alfred, staking) esse padrão não está consistente.

**Correção**:
1. **`src/components/trading/quick-trade/TradingConfirmationDialog.tsx`** (e replicar o padrão em `AlfredChat.tsx`):
   - Sempre que `progressToastId !== null`, garantir que **uma única** branch de saída chama `txToast.confirm`, `txToast.fail` ou `txToast.dismiss`. Adicionar guard no `finally`: se `progressToastId !== null && !toastResolved` → `txToast.dismiss(progressToastId)`.
   - Setar uma flag local `let toastResolved = false` e marcá-la em todo `confirm`/`fail`.
2. **`src/hooks/useTransactionToast.ts`**: adicionar timeout interno opcional. Em `start()`, retornar tanto o id quanto um `autoDismiss(ms)` para garantir que nenhum toast fique "infinity" mais que 60 s sem resolução.

---

## 5) Estado de transação preso entre operações sequenciais (swap, staking, liquidez)

Cobre os mesmos sintomas do #3 mas aplicado a **staking** e **liquidez**, e formaliza o padrão.

**Correção** — aplicar consistentemente em cada serviço:

### A. Blockhash sempre fresco
- `src/services/solana/classicStaking.ts`, `jitoStaking.ts`, `jupiterService.ts`, `meteoraLiquidity.ts`, `meteoraZapIn.ts`: em todo lugar que monta uma transação, chamar `connection.getLatestBlockhash('confirmed')` **dentro do mesmo `try`** que envia. Para Jupiter (que entrega tx pré-construída), reduzir a janela: chamar `executeSwap` imediatamente após `getQuote`, e se passar >30 s, refazer o quote.

### B. Estado resetado em `finally`
- Auditar `useJupiterSwap`, `useSolanaStaking`, `useMeteoraLiquidity` — todos já têm `finally { setIsXxx(false) }`. Adicionar **reset explícito de refs**: `withdrawingTypeRef.current = null` no `finally` do withdraw em `useSolanaStaking` (hoje só zera no `setTimeout` de 10 s — buraco se o usuário tenta resgatar de novo antes).

### C. Toasts e modais limpos antes de nova operação
- Em `QuickTrade.handleConfirmTrade`, `Posicoes.setWithdrawTarget`, `EarnStaking` (botão Resgatar/Depositar) e `AlfredChat` (antes de `handleConfirm`): chamar `toast.dismiss()` (sonner global) para descartar qualquer toast ativo.

### D. Privy sign function validation
- Criar helper em `src/hooks/useSolanaSign.ts`: `validateSignReady(): boolean` retorna `walletsReady && wallets.length > 0 && typeof signTransaction === 'function'`. Chamar antes de cada `signVersionedTx`/`signLegacyTx` — se falso, throw `"Carteira não pronta — aguarde 1 segundo e tente de novo"`.

### E. Confirmation com timeout via Promise.race
- `jupiterService.executeSwap` já tem polling com `MAX_POLLS=30 × 2s = 60s` (linhas 354–378). OK.
- `classicStaking.deposit/withdraw` e `jitoStaking.deposit/withdraw` têm o mesmo padrão. OK.
- `meteoraLiquidity.removeLiquidityFromPool` já tem `Promise.race` com 30 s (linhas 648–661). OK.
- **Adicionar** `Promise.race` de 30 s em `meteoraLiquidity.addLiquidityToPool` (verificar arquivo) e em qualquer outro `confirmTransaction` direto.

---

## 6) APY de liquidez fora da realidade

**Sintoma**: SOL/USDC mostra ~47.557 %, USDT/USDC ~5.805 %.

**Causa raiz** (`src/services/solana/meteoraLiquidity.ts` linha 343):
```
estimatedApy = ((dailyFees / dexData.tvl) * 365 * 100)
```
Volume de 24 h em dia atípico × 365 explode. Sem teto, sem média.

**Correção**:
1. **`src/services/solana/meteoraLiquidity.ts` `fetchLiquidityPoolSingle`**:
   - Aplicar **teto de 300 % a.a.**. Se `estimatedApy > 300`, setar `estimatedApy = -1` (sentinela "variável") e logar o valor cru.
   - Aplicar **piso de 0**: nunca mostrar negativo (exceto sentinela `-1`).
   - Tentar usar `dexData.apy` (se vier da API Meteora pronto) **antes** de calcular manualmente. Só cair no cálculo `dailyFees/tvl*365` quando `dexData.apy` não existe ou é zero.
2. **`src/components/earn/SolanaLiquidityPools.tsx`** (linha 99):
   ```
   {pool.estimatedApy > 0 && pool.estimatedApy <= 300
     ? `~${pool.estimatedApy.toFixed(1)}% estimado ao ano`
     : 'Rendimento variável'}
   ```
   Já está parcialmente correto (`> 0`). Adicionar o teto.
3. **Campo "Ganho por troca"** (linha 113–117): hoje exibe `feeRate * 100`. O `feeRate` vem de `lbPair.parameters.baseFactor / 10000` — que para Meteora DLMM é o "base fee" em fração. Para SOL/USDC isso pode dar `0.6` (60 %), o que está errado — base factor da Meteora não é diretamente uma fração de fee. **Remover esse campo da UI** até validar a fonte correta. Substituir por tooltip explicando "rendimento varia conforme volume".
4. **Estimativas em `LiquidityZapInDialog`**: revisar para usar o mesmo APY com teto. Se o APY for `-1`, exibir "Rendimento variável — não é possível estimar agora" em vez de números.

---

## Arquivos tocados

| Arquivo | Mudança |
|---|---|
| `src/hooks/useMeteoraLiquidity.ts` | `recentlyWithdrawnRef`, atrasar background reload, filtrar re-hydrate |
| `src/components/earn/Posicoes.tsx` | Sincronizar refs com upstream em vez de "additive-only" |
| `src/hooks/useSolanaStaking.ts` | Fallback otimista para `contextJitoBalance`, refresh extra ao mudar `tokens` |
| `src/components/trading/QuickTrade.tsx` | `key` único no dialog para forçar remount |
| `src/components/trading/quick-trade/TradingConfirmationDialog.tsx` | Validação Privy, cleanup de refs, garantir `txToast.dismiss` no finally |
| `src/services/solana/jupiterService.ts` | Log do blockhash, garantir quote-then-execute em <30 s |
| `src/services/solana/classicStaking.ts` | Reset explícito de estado, validações |
| `src/services/solana/jitoStaking.ts` | Idem |
| `src/services/solana/meteoraLiquidity.ts` | Teto 300 % no APY, sentinela `-1`, preferir `dexData.apy` |
| `src/components/earn/SolanaLiquidityPools.tsx` | Render APY com teto, remover campo "Ganho por troca" |
| `src/components/earn/LiquidityZapInDialog.tsx` | Tratar APY sentinela como "variável" |
| `src/hooks/useSolanaSign.ts` | Helper `validateSignReady()` |
| `src/hooks/useTransactionToast.ts` | Auto-dismiss opcional após 60 s |

Sem alterações de schema, sem novas tabelas, sem mudanças globais de UI fora dos pontos listados.

## Validação manual após implementação

1. Resgatar liquidez SOL/USDC pelo botão e via Alfred → card some imediatamente em "Posições" e "Minha Liquidez"; recarregar a página confirma que não voltou.
2. Ter saldo de jitoSOL > 0 → card "Rendimento Premium" aparece em "Posições" com botão Resgatar.
3. Fazer 3 swaps em sequência (SOL→USDC, USDC→SOL, SOL→USDT) sem reload → todos completam, sem toast preso.
4. Fazer staking + liquidez na mesma sessão → sem regressões.
5. Verificar APYs em "Liquidez": nenhum acima de 300 %; quando volume disponível indica estimativa absurda, exibe "Rendimento variável".