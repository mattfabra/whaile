## Recomendação de arquitetura

**Opção B — nova edge function `kamino-ktx`** (proxy limpo para a KTX REST API do Kamino).

Por quê e não as outras:
- **SDK no front (A)**: `@kamino-finance/klend-sdk` + Anchor + IDL = ~500KB+ no bundle, build mais lento, ainda precisa de RPC pago pra cálculos de obligation. Overkill pra 1 produto.
- **Manter `kamino-proxy` (C)**: o código atual mistura paths arbitrários, retry fraco, sem warmup, sem timeout claro. Mais barato reescrever limpo do que remendar.
- **Nova `kamino-ktx` (B)**: endpoints específicos (`/deposit`, `/withdraw`, `/obligation/:wallet`), timeout 20s, retry com backoff exponencial (3 tentativas), CORS correto. Resolve o 502 transitório e o histórico de problemas de uma vez. Não fica órfã: o `kamino-proxy` antigo é deletado.

---

## Plano de rebuild de Renda Real

### 1. Apagar (código morto)

**Componentes:**
- `EarnRealYield.tsx`, `DolarRendendoCard.tsx`, `RendaFixaAmericanaCard.tsx`, `InvestimentoProtegidoCard.tsx`, `MapleCard.tsx`, `MarginfiCard.tsx`, `MeteoraVaultCard.tsx`
- `InvestKaminoModal.tsx`, `RedeemKaminoModal.tsx`, `InvestUSDYModal.tsx`, `RedeemUSDYModal.tsx`, `InvestProtectedModal.tsx`, `ProtectedInvestmentSection.tsx`, `GenericInvestModal.tsx`, `GenericRedeemModal.tsx`

**Hooks:** `useUSDYBalance`, `useKaminoLending`, `useMapleLending`, `useMarginfiLending`, `useMeteoraVault`

**Services:** `kaminoLending.ts`, `kaminoLendingService.ts`, `marginfiLending.ts`, `meteoraVaults.ts`

**Edge function:** `kamino-proxy` (deletada via tool após swap)

**Manter intacto:** tabela `rwa_investments`, `useUnifiedWallet`, `useSolanaSign`, `useMeteoraLiquidity` (reusado pelo Protegido), Liquidez, Staking, Lending Page (que usa Kamino borrow, separado).

### 2. Nova edge function `kamino-ktx`

Endpoints internos:
- `POST /deposit` → `{wallet, amountUsdc}` → retorna `serializedTx` (base64)
- `POST /withdraw` → `{wallet, amountUsdc | "all"}` → retorna `serializedTx`
- `GET  /obligation?wallet=...` → retorna `{depositedUsdc, reserveAddress}`

Cada handler chama `api.kamino.finance` (KTX REST) com timeout 20s + 3 retries exponenciais (500ms / 1.5s / 4s). CORS via `npm:@supabase/supabase-js@2/cors`. Validação Zod no body. Erros retornam `{error, transient: boolean}` pro front saber se é caso de fallback DB.

### 3. Novos hooks (`src/hooks/rwa/`)

- `useKaminoUsdc.ts` — Produto 1
  - `fetchBalance()`: chama `/obligation`; se falhar/0 → fallback `SELECT amount_usdc FROM rwa_investments WHERE asset='KAMINO-USDC' AND wallet_address=...`
  - `deposit(amount)`: `/deposit` → `useSolanaSign.signAndSend` → `INSERT` row
  - `withdraw()`: `/withdraw all` → assina → `DELETE` rows da wallet
- `useMapleSyrup.ts` — Produto 2
  - Mint: `AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj` (validado em Jupiter)
  - `fetchBalance()`: `getParsedTokenAccountsByOwner` no mint syrupUSDC; fallback `asset='MAPLE-SYRUPUSDC'`
  - `deposit(amount)`: Jupiter swap USDC→syrupUSDC via `jupiter-proxy` existente → assina → `INSERT`
  - `withdraw()`: Jupiter swap syrupUSDC→USDC do balance total → assina → `DELETE`
- `useProtectedInvestment.ts` — Produto 3
  - Agrega `useKaminoUsdc` (70%) + `useMeteoraLiquidity` (30%, par USDC-USDT existente)
  - `deposit(amount)`: dispara as duas operações sequenciais; `INSERT` `PROTECTED-KAMINO` (0.7×) e `PROTECTED-METEORA` (0.3×)
  - `withdraw()`: resgata Kamino → resgata Meteora → `DELETE` ambas rows
  - `balance` = soma dos dois

Todos os hooks expõem `{balance, status: 'idle'|'loading'|'depositing'|'withdrawing'|'success'|'error', error, deposit, withdraw, refresh}`. Reset automático de `status` 3s após terminal.

### 4. Nova UI (`src/components/earn/rwa/`)

- `RwaSection.tsx` — orquestra os 3 cards (substitui `EarnRealYield`)
- `RwaCard.tsx` — card genérico (título, APY estimado, saldo, botões Investir/Resgatar)
- `RwaInvestModal.tsx` — modal genérico parametrizado pelo produto
- `RwaRedeemModal.tsx` — idem

Cada modal:
- Botão fecha sempre habilitado
- Timeout de 30s no signing → erro + close + toast
- Em `success`: toast + `onSuccess()` (refetch saldo + close)
- Em `error`: toast + close

### 5. Wiring de posições

- `usePositionsSnapshot.ts` — substituir o import atual de `useKaminoLending` por `useKaminoUsdc` + `useMapleSyrup` + `useProtectedInvestment`. Cada um vira uma entry em `rwaPositions` com label correto.
- Alfred: atualizar mapping `KAMINO-USDC → "Dólar Rendendo"`, `MAPLE-SYRUPUSDC → "Renda Fixa Americana"`, `PROTECTED-* → "Investimento Protegido"` em `useAlfredOperationExecutor` e `alfred-chat` edge function.

### 6. Garantias técnicas

- RPC: `https://rpc.ankr.com/solana` (já corrigido globalmente)
- Assinatura: `useUnifiedWallet().signTransaction` em todos os fluxos
- Posição existente (2 USDC `KAMINO-USDC`) aparece imediatamente via fallback DB
- Sem `kamino-proxy` no código novo

### 7. Checklist de validação

- [ ] 2 USDC do `KAMINO-USDC` aparecem em "Dólar Rendendo" + Posições + Personal Portfolio sem nova tx
- [ ] Investir e resgatar cada um dos 3 produtos ponta a ponta
- [ ] Alfred reconhece os 3 assets
- [ ] Console: 0 erros 403, 0 erros `kamino-proxy`
- [ ] Modal sempre fecha (sucesso, erro, timeout 30s)
- [ ] 2 operações seguidas sem travar "Processando"

---

**Próximo passo:** ao aprovar, executo na ordem 2 → 3 → 4 → 5 → 6, e por último apago a edge function `kamino-proxy` + arquivos legados.
