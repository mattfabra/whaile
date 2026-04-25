## Diagnóstico confirmado

Verifiquei o código atual e o banco. Estado real:

1. **RPC público já não existe** — todo o código de Meteora usa `getSolanaConnection()` (Helius). Nenhuma referência a `api.mainnet-beta.solana.com` no projeto. Não há nada para trocar aqui.
2. **Hidratação Supabase**: o `loadUserDeposits` já popula `aggregated[poolKey]` em memória ANTES de disparar o insert (linhas 170-193 de `useMeteoraLiquidity.ts`). Ou seja: `setUserDeposits` JÁ recebe a posição descoberta on-chain — o `await` no insert é cosmético, não muda o que aparece na tela.
3. **Banco vazio**: `SELECT FROM farming_deposits WHERE wallet_address='3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2'` retorna **0 rows**. E não existe NENHUMA row com `pool LIKE 'liq-%'` em todo o sistema. Logo a UI depende 100% da descoberta on-chain.
4. **`useEarnPositions.liquidityPositions`** (linha 462) só lê de `liquidity.userDeposits`. Se a descoberta on-chain falhar/timeout, mesmo com `onChainPositions` populado, nada aparece.

**Causa raiz mais provável**: `getAllUserLiquidityPositionsOnchain` está retornando `[]` (timeout de 60s, erro engolido pelo `withTimeoutFallback`, ou o SDK não está encontrando a posição via `getProgramAccounts`). Sem esse retorno, nada hidrata `aggregated` e a UI fica vazia.

## Correções

### 1. Fallback em `useEarnPositions.ts` (a correção que destrava tudo)

No `liquidityPositions` useMemo, depois do `.filter(Boolean)`, se o array ficar vazio mas `liquidity.onChainPositions` tiver alguma entrada com saldo > 0, montar os items diretamente a partir dele (com `depositedA/B = currentA/B`, earnings vindos de `feeA/feeB`). Isso garante que QUALQUER posição on-chain detectada apareça, mesmo sem row no Supabase nem registro de cost basis.

### 2. Seed manual da posição USDT/USDC conhecida

Inserir via migration a row que sabemos que existe on-chain, para que mesmo se o SDK falhar a posição apareça com cost basis correto:

```sql
INSERT INTO farming_deposits (wallet_address, pool, amount_token_a, amount_token_b, auto_compound, created_at)
VALUES ('3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2', 'liq-USDT/USDC', 0.985756, 0.986436, false, NOW());
```

Importante: o pool USDT/USDC no código está com `tokenA=USDC, tokenB=USDT` (ajuste recente). Vou inserir respeitando essa ordem (`amount_token_a = USDC = 0.985756`, `amount_token_b = USDT = 0.986436`).

### 3. Diagnóstico visível (sem mexer no SDK)

Adicionar log explícito em `discoverPositionsWithFallback` mostrando:
- quantos positions o bulk retornou
- quanto tempo demorou
- se caiu no fallback per-pool e quantos esse retornou

Isso confirma se o problema é timeout do bulk ou se o SDK simplesmente não encontra. Sem alterar lógica.

### 4. Tornar hidratação síncrona (cosmético, mas pedido)

Trocar o `.then()` fire-and-forget por `await` no insert de hidratação. Não muda o que aparece (já mostrei acima), mas remove o aviso da Stack Overflow e evita race condition em refreshes manuais.

## Arquivos alterados

- `src/hooks/useEarnPositions.ts` — adiciona fallback `onChainPositions → liquidityPositions` quando `userDeposits` está vazio
- `src/hooks/useMeteoraLiquidity.ts` — `await` no insert de hidratação + logs de diagnóstico em `discoverPositionsWithFallback`
- Nova migration SQL — seed da row `liq-USDT/USDC` para a wallet `3rYu1hVg…RN2`

## Resultado esperado

Depois disso, ao abrir Posições:
- Se o seed funcionar: posição USDT/USDC aparece **imediatamente** (~$1.97), mesmo offline do RPC
- Se o RPC funcionar: ganhos/saldo on-chain atualizam por cima do seed
- Se nem RPC nem Supabase tivessem dados, mas o SDK pegasse algo: o fallback do passo 1 ainda renderizaria

Aprove para eu aplicar as 4 mudanças.