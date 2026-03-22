

## Plan: Ondo Finance USDY Integration on Renda Real

### Overview
Activate the "Títulos do Governo EUA" card with real USDC→USDY swap via Jupiter, while keeping all other cards as "Em breve".

### Database

**New table: `rwa_investments`**
```sql
CREATE TABLE public.rwa_investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  asset text NOT NULL DEFAULT 'USDY',
  amount_usdc numeric NOT NULL,
  amount_usdy numeric NOT NULL,
  tx_hash text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.rwa_investments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert rwa investments"
  ON public.rwa_investments FOR INSERT TO public
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE POLICY "Anyone can read rwa investments"
  ON public.rwa_investments FOR SELECT TO public
  USING (true);
```

### File Changes

#### 1. `src/hooks/useUSDYBalance.ts` (new)
Custom hook to fetch USDY SPL token balance for the connected wallet using `@solana/web3.js` and the RPC endpoint. Token mint: `A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6`.

#### 2. `src/components/earn/InvestUSDYModal.tsx` (new)
Modal component with:
- Title: "Investir em Títulos do Governo Americano"
- Description about US Treasury yield (~5% a.a.)
- USDC amount input field
- Info text: "Você receberá USDY — seu comprovante digital de investimento"
- "Confirmar investimento" button
- Uses `useJupiterSwap` hook to swap USDC→USDY
- Saves transaction to `rwa_investments` table
- Shows success toast on completion
- If wallet not connected: "Conecte sua carteira Whaile para investir"

#### 3. `src/components/earn/USAAssets.tsx` (modify)
- **"Títulos do Governo EUA" card**: Remove "Em Preparação" badge, add green "Ativo" badge. Show "Investir agora" button. Display USDY balance if > 0 ("Seu investimento: X USDY"). Update description to friendly Portuguese (no technical terms).
- **"Crédito Privado EUA" card**: Change badge to "Em breve".

#### 4. `src/components/earn/BrazilAssets.tsx` (modify)
- Add message below each card description: "Em breve — Tesouro Selic tokenizado chegando para você"
- Change badge text from "Em Preparação" to "Em breve"

### Technical Details
- Jupiter swap: reuse existing `useJupiterSwap` hook — `fetchQuote('USDC', 'USDY', amount)` then `executeSwap()`
- USDY balance: use `Connection.getParsedTokenAccountsByOwner` with USDY mint to get SPL balance
- No changes to Quick Trade, Staking, Farming, header, or any other screens

