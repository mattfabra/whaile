

## Bug fix: Liquidez (Meteora DLMM) — 3 erros encadeados

### Diagnóstico

**Erro 1 — `POST https://api.mainnet-beta.solana.com/ 403 (Forbidden)`**
O Meteora SDK (`DLMM.create`, `getActiveBin`, `getPositionsByUserAndLbPair`) e o `connection.simulateTransaction` interno fazem **muitas chamadas RPC pesadas** (`getProgramAccounts`, `getMultipleAccounts`). Em `src/services/solana/meteoraLiquidity.ts:80`, o `Connection` é criado com `VITE_SOLANA_RPC_URL` (Helius), **mas** o próprio SDK do `@meteora-ag/dlmm` instancia internamente uma `Connection` com o RPC público padrão (`api.mainnet-beta.solana.com`) para alguns endpoints — esse é o 403. Além disso, o método `getEstimatedComputeUnitUsageWithBuffer` chama `simulateTransaction` que também acaba batendo no RPC público em alguns paths.

**Erro 2 — `Program log: Error: insufficient funds` na instrução `TransferChecked`**
O fluxo `initializePositionAndAddLiquidityByStrategy` no DLMM:
1. Cria a posição
2. Cria os ATAs de SOL/USDT
3. Faz `SyncNative` (envolve SOL nativo em wSOL **na conta do usuário**)
4. Tenta `TransferChecked` para mover wSOL para o pool

A conta wSOL recém-criada precisa receber lamports = `amountA` + rent (~0.002 SOL) **antes** do `SyncNative`. O SDK gera essas instruções automaticamente, **mas o Whaile UI não reserva o buffer de fee** (0.01 SOL — `mem://technical/solana/fee-buffer-policy`). Saldo do log = `0.138757549 SOL`. Se o usuário tentou depositar perto do máximo (ex. 0.13 SOL), sobra menos de 0.01 SOL para taxa + rent dos 2 ATAs + rent da posição (~0.057 SOL para a position account do DLMM!) → falta de SOL no momento do `TransferChecked` para o wSOL.

Não há validação de saldo mínimo, nem aviso ao usuário, nem limite de "max disponível − buffer".

**Erro 3 — `Nenhuma carteira disponível para assinatura`**
O fluxo do Meteora gera **múltiplas transações** (`Array.isArray(createPositionTx)` em `meteoraLiquidity.ts:212`). O loop assina cada uma sequencialmente. Após o usuário cancelar/falhar a 1ª (por causa do erro 2), o `wallets[]` do Privy momentaneamente fica vazio (race após erro de simulação) e a chamada subsequente cai em `signWithExternalProvider`, que dispara essa mensagem porque não há `window.solana` (usuário usa Privy embedded).

**Causa raiz:** `signLegacyTransaction` em `signTransaction.ts` cai no fallback `signWithExternalProvider` quando `resolveWallet` retorna `null` — e isso acontece se `wallets[]` ainda não está populado **no momento** da chamada (não no momento de montar o callback). O `signTransactionFn` em `UnifiedWalletContext.tsx:331` captura `wallets` via closure no `useCallback`, mas o array de wallets do Privy pode ser substituído por referência nova entre o momento que o usuário clica "Depositar" e o momento que cada uma das N transações do Meteora é assinada.

---

### Correções

**1. `src/services/solana/meteoraLiquidity.ts` — forçar Helius no SDK**

- Substituir todas as instâncias de `getConnection()` para passar `commitment: 'confirmed'` + `confirmTransactionInitialTimeout: 60000`.
- Importante: o construtor `DLMM.create(connection, poolAddress, opts?)` aceita um 3º parâmetro com `cluster`/`programId`. Investigar API e — se possível — passar a conexão Helius explicitamente.
- Adicionar `try/catch` em volta de `simulateTransaction` para não travar com 403; logar e seguir.

**2. `src/services/solana/meteoraLiquidity.ts` — validar saldos antes de montar a tx**

Antes de chamar `initializePositionAndAddLiquidityByStrategy`:

```ts
const RENT_BUFFER_SOL = 0.06; // 2 ATAs + position account + tx fees
const FEE_BUFFER_SOL = 0.01;  // mem://technical/solana/fee-buffer-policy
const userSol = (await connection.getBalance(userPubkey)) / LAMPORTS_PER_SOL;

const requiredSol = (pool.tokenA.symbol === 'SOL' ? amountA : 0) 
                  + (pool.tokenB.symbol === 'SOL' ? amountB : 0) 
                  + RENT_BUFFER_SOL + FEE_BUFFER_SOL;

if (userSol < requiredSol) {
  return {
    success: false,
    error: `Saldo SOL insuficiente. Você tem ${userSol.toFixed(4)} SOL e precisa de ${requiredSol.toFixed(4)} SOL (incluindo ~0.07 SOL para taxas e aluguel das contas).`
  };
}
```

Para tokens não-SOL (USDT, USDC, etc.), validar via `getTokenAccountBalance`. Se faltar, retornar erro claro: `"Saldo insuficiente de USDT. Você tem X, precisa de Y."`.

**3. `src/components/earn/SolanaLiquidityPools.tsx` — exibir saldo + botão "Máx"**

No diálogo de depósito:
- Mostrar saldo disponível de cada token (consumir `solBalance` e `tokens` do `useUnifiedWallet`).
- Botão "Máx" que para SOL aplica `solBalance − 0.07` (rent + fee buffer); para SPL, aplica saldo total.
- Bloquear `Confirmar Depósito` se valor > saldo disponível com mensagem inline.

**4. `src/contexts/UnifiedWalletContext.tsx` — `signTransaction` que sempre lê `wallets` atualizado**

- Criar `walletsRef = useRef(wallets)` atualizado em `useEffect`.
- `signTransactionFn` consome `walletsRef.current` em vez do valor do closure.
- Antes de chamar `signLegacyTransaction`, esperar até 4s (poll a cada 200ms) por `walletsRef.current.length > 0` quando `authenticated && privyAddress`. Garante que assinaturas sequenciais (caso Meteora) não vejam um wallets vazio momentâneo.

**5. `src/services/solana/signTransaction.ts` — mensagem de erro clara**

- Quando `resolveWallet` retornar `null` E `preferredAddress` é Privy, **não** cair em `signWithExternalProvider`. Em vez disso, lançar:
  `"Carteira Whaile (Privy) ainda inicializando. Aguarde alguns segundos e tente novamente."`
- Isso elimina a confusão de "Nenhuma carteira disponível" para usuários Privy.

**6. `src/hooks/useMeteoraLiquidity.ts` — surfacing de erros**

Em vez de `toast.error('Falha ao depositar')` genérico, propagar `result.error` (já retornado pelo service):
```ts
if (!result.success) {
  toast.error(result.error || 'Falha ao depositar', { duration: 8000 });
  return false;
}
```
Assim usuário vê "Saldo SOL insuficiente..." em vez de mensagem genérica.

---

### Resultado esperado

| Cenário | Antes | Depois |
|---|---|---|
| Depósito SOL/USDT com saldo apertado | "insufficient funds" cripto + travamento | Validação prévia com mensagem em PT-BR clara |
| RPC público 403 | SDK quebra silenciosamente | Helius forçado; logs de fallback se algum endpoint do SDK escapar |
| Múltiplas txs do Meteora | "Nenhuma carteira disponível" no meio | `walletsRef` vivo; espera 4s por wallets se necessário |
| Erro genérico no toast | "Falha ao depositar" | "Saldo SOL insuficiente. Você tem 0.13, precisa de 0.20." |
| Botão "Máx" no diálogo | inexistente, usuário chuta valor | Calcula saldo − 0.07 SOL automaticamente |

### Arquivos alterados

1. `src/services/solana/meteoraLiquidity.ts` — RPC explícito, validação de saldo SOL/SPL pré-tx, propagação de erros claros.
2. `src/components/earn/SolanaLiquidityPools.tsx` — exibir saldo + botão "Máx" + validação inline.
3. `src/contexts/UnifiedWalletContext.tsx` — `walletsRef` vivo + espera curta por wallets no `signTransactionFn`.
4. `src/services/solana/signTransaction.ts` — mensagem específica para Privy não inicializado em vez de "Nenhuma carteira".
5. `src/hooks/useMeteoraLiquidity.ts` — repassar `result.error` no toast (não mais genérico).

Sem mudança em backend, banco, outras telas (Staking, Farming, Lending, RWA), Alfred ou onboarding.

