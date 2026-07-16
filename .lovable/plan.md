## Problema

Depois de investir (via Alfred ou manualmente), o "valor investido" exibido na posição fica ligeiramente **abaixo** do valor pedido. Já foi corrigido em Liquidez; agora precisa ser corrigido em Renda Real (Dólar Rendendo/Ondo, Renda Fixa Americana/Maple, Investimento Protegido), Staking (bSOL clássico e jitoSOL premium) e Lending (SOL e USDT via Kamino).

### Por que acontece

Todos esses produtos usam Jupiter swap ou depósito via protocolo externo, então o saldo **on-chain** logo após o depósito reflete o token que o usuário recebeu, não o valor bruto que ele enviou:

- **Staking**: `SOL → bSOL/jitoSOL` via Jupiter (slippage 100 bps + rounding). Ex.: 1 SOL vira ~0.977 bSOL; ao ler on-chain, `solEquivalent = 0.977 × rate ≈ 0.995 SOL`. Aparece 0.995 em vez de 1.
- **Renda Real (Ondo/Maple)**: `USDC → USDY / syrupUSDC` via Jupiter (slippage + spread). O DB registra `amount_usdc = 1` (requested), mas se o `refresh` roda antes do row aparecer no SELECT (ou se DB read falha), o `Math.max(onchain, db)` usa o saldo on-chain (~0.94) e aparece menos.
- **Lending Kamino**: o card lê `obligation.deposits.amount` on-chain, que carrega arredondamento do protocolo. Não há linha no DB registrando o valor exato que o usuário pediu para depositar.

### Solução (padrão único, já validado em Liquidez)

Adotar em todos os produtos: **o valor exibido como "principal / valor investido" vem sempre do DB (o valor que o usuário pediu)**, não do on-chain. O on-chain só é usado para:
- Detectar se a posição ainda existe (0 = zerada).
- Calcular `yield = valor_atual_on_chain − principal_db`, floored em 0 no início (nunca mostrar principal negativo/menor).

## Arquivos a alterar

### 1. Renda Real (`src/hooks/rwa/`)

**`useOndoUsdyDR.ts`, `useMapleSyrup.ts`, `useKaminoUsdc.ts`, `useProtectedRwa.ts`**

- Reescrever `refresh()` para que o `balance` (principal exibido) priorize **`dbBalance` sempre que houver linhas**, em vez de `Math.max(onchain, db)`.
- Só cair para on-chain quando `dbBalance === 0` (nenhuma linha no DB) — nesse caso a posição foi criada por outro caminho e mostramos o que a chain diz.
- Se o SELECT falhar (403/timeout), manter o `cached` anterior — nunca substituir por um número menor.
- No `deposit()`: reforçar o update otimista `emitRwaBalanceChanged(address, ASSET, prev + amountUsdc)` **antes** do `refresh()` (já feito) e garantir que o `refresh` posterior não sobrescreva com valor menor (a nova regra `db > 0 ⇒ usa db` cuida disso).
- No `withdraw()`: manter o comportamento atual (zera tudo).

### 2. Staking (`src/hooks/useSolanaStaking.ts`)

- Adicionar novo campo derivado `classicPrincipalSol` / `premiumPrincipalSol` = `getStoredDeposit(wallet, type)` (soma de `staking_deposits.amount_sol`).
- Alterar o retorno do hook para expor `principalSol` (valor investido do DB) além de `solEquivalent` (valor on-chain atual).
- `earnings = max(0, solEquivalent - principalSol)` — nunca negativo no início.
- Ajustar os componentes que exibem "valor investido" (`EarnStaking.tsx`, cards de posição de staking em `MinhasPosicoes`, `RealYieldBlock` e `usePositionsSnapshot`) para usar `principalSol` como principal e mostrar `earnings` separado. O `solEquivalent` continua usado só para o botão "resgatar tudo" e para o cálculo interno do yield.

### 3. Lending Kamino (`src/hooks/lending/`)

- Criar migração `lending_deposits` (wallet_address, token, amount, tx_hash, created_at) + policies (owner-only) + grants — mesmo padrão de `rwa_investments`.
- Em `KaminoLendingTab.tsx` (fluxo de depósito), após o swap/deposit confirmar, inserir linha em `lending_deposits` com o `amount` originalmente pedido pelo usuário.
- Em `useKaminoLendingPositions.ts`: além do `obligation.deposits` on-chain, buscar o somatório de `lending_deposits` do usuário por token (subtraindo saques registrados). Retornar por token:
  - `principal = max(sum(db_deposits) - sum(db_withdraws), 0)`
  - `onchain = obligation.deposits[token].amount`
  - `displayAmount = principal > 0 ? principal : onchain` (mesma regra do RWA).
- No fluxo de resgate (`useLending`/`KaminoLendingTab`): inserir linha negativa em `lending_deposits` (ou `lending_withdrawals`) com o valor efetivamente resgatado, para o principal cair corretamente.

### 4. Alfred (`src/hooks/useAlfredOperationExecutor.ts`)

- Já passa `amount` bruto para cada hook — nenhuma alteração no valor enviado. Só garantir que, para staking/lending/RWA via Alfred, o valor originalmente solicitado seja o que entra em `deposit(amount)` (é o caso hoje). Nada muda aqui além de uma verificação.

## Detalhes técnicos

**Regra unificada em todos os hooks**:
```ts
const finalPrincipal =
  dbRows.length > 0 ? dbBalance :          // DB é a verdade quando há linhas
  onchainErrored     ? cached :             // DB vazio + RPC erro → cache
                       onchainBalance;      // DB vazio + RPC ok → chain
```

**Migração SQL** (esboço):
```sql
CREATE TABLE public.lending_deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  token text NOT NULL,               -- 'SOL' | 'USDT' | 'USDC'
  amount numeric NOT NULL,           -- positivo = depósito, negativo = resgate
  tx_hash text,
  created_at timestamptz DEFAULT now()
);
GRANT SELECT, INSERT ON public.lending_deposits TO authenticated;
GRANT ALL ON public.lending_deposits TO service_role;
ALTER TABLE public.lending_deposits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_rw" ON public.lending_deposits
  FOR ALL TO authenticated
  USING (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address')
  WITH CHECK (wallet_address = current_setting('request.jwt.claims', true)::json->>'wallet_address');
```
(o predicado da RLS será ajustado para o mesmo padrão que já usamos em `rwa_investments`.)

## O que NÃO muda

- Valores efetivamente enviados on-chain continuam iguais (o swap/deposit do protocolo é o mesmo).
- Yield real (rendimento) continua vindo do on-chain — o que muda é só a **exibição do principal**, que passa a ser o valor pedido pelo usuário.
- Taxas Whaile (0.1% swap, 5% rendimento, 0.1% borrow) permanecem intactas.
- Fluxo do Alfred, assinatura Privy e modais existentes seguem funcionando.
