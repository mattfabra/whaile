

## Plano: Implementar taxas Whaile em todas as features

### Visão geral

Criar um sistema centralizado de cobrança de taxas (fee) que se integra em cada feature (Swap, Staking, Farming, Liquidez, Renda Real, Lending, Borrow). A taxa é enviada via transferência SOL/token para a wallet da Whaile antes ou após a operação principal. Cada cobrança é registrada no Supabase.

### Etapas

**1. Criar tabela `whaile_fees` no Supabase**

Migration SQL:
```sql
CREATE TABLE public.whaile_fees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  feature text NOT NULL,
  fee_amount numeric NOT NULL DEFAULT 0,
  fee_token text NOT NULL,
  fee_amount_brl numeric DEFAULT 0,
  tx_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.whaile_fees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert fees" ON public.whaile_fees FOR INSERT TO public
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE POLICY "Anyone can read own fees" ON public.whaile_fees FOR SELECT TO public
  USING (true);
```

**2. Criar serviço centralizado de taxas** (`src/services/solana/whaileFeeService.ts`)

- Constante `WHAILE_FEE_WALLET = "remqXNDbFcFy8J69szpv38jYCg6QHfyUXf3cFRuBG9M"`
- Constantes de taxas: `SWAP_FEE_RATE = 0.001`, `YIELD_FEE_RATE = 0.05`, `BORROW_FEE_RATE = 0.001`
- Função `sendWhaileFee(fromAddress, amountSol, signTransaction)` — envia SOL para fee wallet via `SystemProgram.transfer`
- Função `calculateSwapFee(amount)` → 0.1%
- Função `calculateYieldFee(yield)` → 5% do rendimento (retorna 0 se rendimento ≤ 0)
- Função `calculateBorrowFee(amount)` → 0.1%
- Função `saveFeeToDB(walletAddress, feature, feeAmount, feeToken, feeAmountBrl, txHash)`
- A função de envio é best-effort: se falhar, loga o erro e retorna sem bloquear

**3. Integrar taxa no Swap** (`src/components/trading/quick-trade/TradingConfirmationDialog.tsx`)

- Antes de `executeJupiterSwap()`, calcular 0.1% do `fromAmount`
- Enviar taxa via `sendWhaileFee()` 
- Exibir linha no modal: "Taxa Whaile: 0.1% = X [token]" + tooltip
- Salvar no DB com feature = "swap"
- Se envio da taxa falhar, prosseguir com o swap normalmente

**4. Integrar taxa no Staking** (`src/components/earn/EarnStaking.tsx`)

- No `handleWithdraw`, após o resgate, calcular rendimento = (valor resgatado - valor depositado original)
- Se rendimento > 0, calcular 5% e enviar via `sendWhaileFee()`
- Exibir no formulário de resgate: "Taxa Whaile: 5% sobre rendimento = X SOL"
- Salvar no DB com feature = "staking"

**5. Integrar taxa no Farming** (`src/components/earn/EarnFarming.tsx` + `GenericRedeemModal.tsx`)

- Mesma lógica do Staking: calcular rendimento no resgate e cobrar 5%
- Como o `GenericRedeemModal` é compartilhado, adicionar props opcionais: `feeFeature`, `originalInvestment`, `feeToken`
- Quando essas props estiverem presentes, exibir e cobrar a taxa
- Salvar no DB com feature = "farming"

**6. Integrar taxa na Liquidez** (via `GenericRedeemModal` compartilhado)

- Mesma lógica do Farming, usando feature = "liquidez"

**7. Integrar taxa em Renda Real** (`RedeemUSDYModal`, `RedeemKaminoModal`, `GenericRedeemModal`)

- Cada modal de resgate calcula rendimento (valor atual - investimento original do Supabase)
- Cobrar 5% se rendimento > 0
- feature = "renda_real"

**8. Integrar taxa no Lending** (`src/components/lending/KaminoLendingTab.tsx`)

- No `handleWithdraw`, calcular juros acumulados e cobrar 5%
- Exibir: "Taxa Whaile: 5% sobre juros = X [token]"
- feature = "lending"

**9. Integrar taxa no Borrow** (`src/components/lending/KaminoBorrowTab.tsx`)

- No `handleBorrow`, antes de executar, calcular 0.1% do valor emprestado
- Enviar taxa e exibir: "Taxa Whaile: 0.1% = X [token]"
- feature = "borrow"

**10. Transparência — tooltip em todos os modais**

- Adicionar ao lado de cada linha de taxa um ícone `Info` com tooltip: "Essa taxa mantém a plataforma funcionando e financia novas funcionalidades"
- Converter valor da taxa para BRL via `useUsdBrlRate` e exibir: "≈ R$ X"

### Arquivos modificados/criados

| Ação | Arquivo |
|------|---------|
| Criar | `src/services/solana/whaileFeeService.ts` |
| Criar | Migration `whaile_fees` table |
| Editar | `src/components/trading/quick-trade/TradingConfirmationDialog.tsx` |
| Editar | `src/components/earn/EarnStaking.tsx` |
| Editar | `src/components/earn/GenericRedeemModal.tsx` |
| Editar | `src/components/earn/RedeemUSDYModal.tsx` |
| Editar | `src/components/earn/RedeemKaminoModal.tsx` |
| Editar | `src/components/lending/KaminoLendingTab.tsx` |
| Editar | `src/components/lending/KaminoBorrowTab.tsx` |

### Regra de segurança

- Se rendimento ≤ 0, taxa = 0 (nunca cobrar sobre perda)
- Se transferência de taxa falhar, operação continua normalmente
- Todas as taxas são best-effort, nunca bloqueiam o fluxo principal

