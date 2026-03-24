

## Plan: Reorganize Renda Real by Risk Profile + Add Kamino Finance

### Overview
Replace the Brasil/EUA tab structure with 3 risk-profile sections (Conservador, Moderado, Arrojado) on a single scrollable page. Keep all existing Ondo/USDY integration. Add Kamino Finance USDC lending for the Moderado section.

### File Changes

#### 1. `src/components/earn/EarnRealYield.tsx` — Rewrite
Remove Tabs (Brasil/EUA). Render 3 sections sequentially:
- Section header with colored emoji indicator (green/yellow/red)
- `<ConservadorSection />` — existing Ondo card
- `<ModeradoSection />` — new Kamino card
- `<ArrojadoSection />` — "Em breve" card
- Footer note: "Tesouro Selic tokenizado — Em breve"

Remove imports of `BrazilAssets`, `USAAssets`, Tabs.

#### 2. `src/components/earn/USAAssets.tsx` — Rename/Refactor to `ConservadorSection.tsx`
Keep 100% of existing Ondo integration (balance, modals, yield simulation). Changes:
- Remove Crédito Privado card
- Update grid to single card (full width)
- Update description text: "Seu dinheiro aplicado em títulos do governo dos Estados Unidos. Seguro, estável e em dólar."
- Replace "USDY" display with "comprovante digital" where user-facing

#### 3. `src/components/earn/ModeradoSection.tsx` — New
Card "Renda em Dólar" with:
- Badge green "Ativo"
- Description: "Seu dinheiro emprestado para traders profissionais e gera rendimento em dólar todo dia."
- ~10% a.a. yield info
- Balance display (kUSDC from Kamino)
- "Investir agora" button → opens `InvestKaminoModal`
- "Resgatar" button when balance > 0

#### 4. `src/components/earn/ArrojadoSection.tsx` — New
Simple card with red indicator, "Em breve" badge, description about high-yield opportunities. No functionality.

#### 5. `src/components/earn/InvestKaminoModal.tsx` — New
Modal similar to InvestUSDYModal:
- Title: "Investir em Renda em Dólar"
- Description: "Seu dinheiro é emprestado para traders profissionais. Rendimento estimado de 10% ao ano em dólar."
- USDC amount input
- Yield simulation (5% for 6mo, 10% for 1yr) with BRL conversion
- On confirm: deposit USDC into Kamino lending via klend-sdk
- Save to `rwa_investments` with `asset: 'KAMINO-USDC'`

#### 6. `src/components/earn/RedeemKaminoModal.tsx` — New
Withdraw from Kamino lending reserve. Similar structure to RedeemUSDYModal.

#### 7. `src/services/solana/kaminoLending.ts` — New
Service using `@kamino-finance/klend-sdk`:
- `getMarket()`: load Kamino main market, get USDC reserve stats (APY, total deposits)
- `buildDepositTx()`: use `KaminoAction.buildDepositReserveLiquidityTxns` to build deposit transaction
- `buildWithdrawTx()`: use `KaminoAction.buildWithdrawTxns` to build withdraw transaction
- Market address: `7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF` (Kamino main market)

#### 8. `src/hooks/useKaminoLending.ts` — New
Hook that wraps the service:
- `deposit(amount)`: build tx → sign via Privy → send → save to Supabase
- `withdraw(amount)`: build tx → sign via Privy → send
- `balance`: user's deposited USDC in Kamino (from obligation)
- `apy`: current USDC lending APY from reserve stats

#### 9. Install `@kamino-finance/klend-sdk`

#### 10. Delete `src/components/earn/BrazilAssets.tsx` — No longer needed

### Technical Details
- Kamino deposit flow: `KaminoAction.buildDepositReserveLiquidityTxns(market, amount, usdcMint, signer, obligation)` returns transaction instructions → build VersionedTransaction → sign via Privy → send via RPC
- Kamino withdraw flow: `KaminoAction.buildWithdrawTxns(market, amount, usdcMint, signer, obligation)`
- User balance: `market.getObligationByWallet(walletPubkey)` to get deposited amounts
- APY: `market.getReserve("USDC").stats.supplyAPY`
- All user-facing text in Portuguese, no technical terms (Kamino, kUSDC, etc.)

### Files Summary
1. `src/components/earn/EarnRealYield.tsx` — rewrite (remove tabs, 3 sections)
2. `src/components/earn/ConservadorSection.tsx` — renamed from USAAssets (keep Ondo)
3. `src/components/earn/ModeradoSection.tsx` — new (Kamino card)
4. `src/components/earn/ArrojadoSection.tsx` — new (Em breve)
5. `src/components/earn/InvestKaminoModal.tsx` — new modal
6. `src/components/earn/RedeemKaminoModal.tsx` — new modal
7. `src/services/solana/kaminoLending.ts` — new service
8. `src/hooks/useKaminoLending.ts` — new hook
9. Delete `src/components/earn/BrazilAssets.tsx`
10. Delete `src/components/earn/USAAssets.tsx` (replaced by ConservadorSection)

