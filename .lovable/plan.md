
## Contexto

Após resgatar Staking Clássico (bSOL), Premium (JitoSOL) ou Liquidez, a posição continua aparecendo na UI. Além disso, o resgate manual de JitoSOL deixa um resíduo (0.081 jitoSOL) na carteira — o resgate manual deveria sempre zerar a posição.

Investiguei `useSolanaStaking.ts`, `Posicoes.tsx`, `useMeteoraLiquidity.ts`, `jitoStaking.ts` e `classicStaking.ts`. As causas estão claras.

---

## Causas raiz

### Problema 1 — Posições não somem

**Staking (bSOL e jitoSOL)**: `useSolanaStaking` lê o saldo combinando RPC com o saldo do `UnifiedWalletContext` (`tokens`):
```
tokenBalance = Math.max(contextBalance, rpc.tokenBalance)
```
Esse `contextBalance` é cacheado e demora para atualizar após o resgate. Pior ainda, o "fallback otimista" (linhas 281–290) força o saldo do contexto sempre que `balances.premiumBalance < EPS`. Resultado: mesmo o RPC retornando 0, a UI continua mostrando jitoSOL/bSOL "fantasma". Não há proteção tipo `recentlyWithdrawn` como existe na liquidez.

**Liquidez**: o hook `useMeteoraLiquidity` já tem a lógica correta (`recentlyWithdrawnRef` + limpeza imediata de estado e cache). Mas em `Posicoes.tsx`, a renderização tem refs próprios (`onChainPositionsRef`, `userDepositsRef`) que mantêm a posição enquanto a chave existir, e a re-descoberta do hook eventualmente re-insere o `farming_deposits` se o on-chain ainda mostrar a posição (propagação). Precisamos garantir o sinal de "acabei de resgatar" também na UI.

### Problema 2 — Resgate parcial de JitoSOL

Em `Posicoes.tsx`:
```
staking.withdraw(item.type, item.solEquiv, item.tokenBalance)
```
O `item.tokenBalance` vem do hook, que pode estar com valor desatualizado/cacheado. Como `jitoStaking.withdraw` apenas faz **clamp para baixo** (nunca para cima), se a UI passou 0.91 jitoSOL mas a carteira tem 0.99 jitoSOL on-chain, o swap usa 0.91 e sobra 0.08.

Regra de negócio: **resgate manual sempre = 100% on-chain**. Apenas o Alfred pode resgatar valor parcial.

---

## Plano de correção

### 1. Staking — invalidar saldo imediatamente ao resgatar (`useSolanaStaking.ts`)

- Adicionar `recentlyWithdrawnRef: { classic?: number; premium?: number }` (timestamp).
- No início de `withdraw()`, **antes de qualquer await**:
  - Setar `recentlyWithdrawnRef.current[type] = Date.now()`.
  - Zerar otimisticamente: `setBalances` zerando `${type}Balance`, `${type}SolEquivalent`, `${type}Earnings`.
- No `readType`/`refreshType`: enquanto `recentlyWithdrawn` estiver ativo (TTL 60s) para esse tipo:
  - Ignorar o `contextBalance` (não usar `Math.max` com ele).
  - Não restaurar do "último valor conhecido" se o RPC retornar 0.
- No "fallback otimista" (linhas 281–290): se `recentlyWithdrawn[type]` ativo, **não** usar `contextJitoBalance`/`contextBsolBalance`; respeitar o zero.
- TTL: 60s ou até que duas leituras consecutivas do RPC retornem zero.

### 2. Staking — resgate manual sempre 100% (`useSolanaStaking.ts` + `Posicoes.tsx` + serviços)

- Adicionar parâmetro opcional `forceMax: boolean` em `withdraw` do hook e propagar para `classicStaking.withdraw` / `jitoStaking.withdraw` como `forceFullBalance`.
- Nos serviços: quando `forceFullBalance === true`:
  - Ignorar completamente o `tokenAmount` recebido.
  - Ler `getBalance` on-chain e usar `Math.floor(tokenBalance * LAMPORTS_PER_SOL)` como `bsolLamports`/`jitosolLamports` (sem MIN_LAMPORTS check para resíduos zeráveis, ou manter mas apenas para posições que já são dust).
- Em `Posicoes.tsx` linha 250: trocar para `staking.withdraw(item.type, item.solEquiv, undefined, /*forceMax*/ true)`.
- Alfred continua chamando sem `forceMax` → mantém comportamento parcial.

### 3. Liquidez — sincronizar refs locais de `Posicoes.tsx` com sinal de "recém-resgatado"

- Expor do `useMeteoraLiquidity` uma função `wasRecentlyWithdrawn(poolKey)` (já existe internamente como `isRecentlyWithdrawn`).
- Em `Posicoes.tsx`, ao montar `liquidityItems`, filtrar fora qualquer pool com `wasRecentlyWithdrawn(poolKey) === true`, independente do que `effectiveOnChain` ou `effectiveDeposits` digam.
- Também limpar `onChainPositionsRef.current[poolKey]` e `userDepositsRef.current` quando o pool for marcado como recém-resgatado.

### 4. Liquidez — bloquear hidratação cruzada do `farming_deposits` durante janela de resgate

No `loadUserDeposits` do `useMeteoraLiquidity`, o bloco de hidratação automática (linhas 295–315) já checa `isRecentlyWithdrawn`. Confirmar que o `delete` do Supabase em `withdraw` (linhas 564–569) ocorre **antes** do `await` de 8s — sim, já está. Apenas adicionar log e garantir que o `aggregated[poolKey]` é deletado mesmo quando vem só do Supabase (linhas 319–323 — já está). Sem mudança aqui, apenas validação.

### 5. Verificação manual após o fix

- Resgatar bSOL → posição some imediatamente da aba Posições e do card Staking Clássico.
- Resgatar jitoSOL via botão "Resgatar tudo" → carteira fica com 0 jitoSOL (não 0.08).
- Resgatar liquidez via diálogo → card e posição desaparecem imediatamente sem recarregar.
- Recarregar a página em até 60s após resgate → posições continuam ausentes.

---

## Arquivos afetados

- `src/hooks/useSolanaStaking.ts` — recentlyWithdrawnRef, fallback condicional, parâmetro `forceMax`.
- `src/services/solana/jitoStaking.ts` — flag `forceFullBalance` no `withdraw`.
- `src/services/solana/classicStaking.ts` — flag `forceFullBalance` no `withdraw`.
- `src/components/earn/Posicoes.tsx` — passar `forceMax=true` no resgate manual; filtrar pools recém-resgatados.
- `src/hooks/useMeteoraLiquidity.ts` — expor `isRecentlyWithdrawn` no retorno do hook.

Posso prosseguir com a implementação?
