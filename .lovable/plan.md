

## Plan: Build Complete Wallet Ecosystem from Scratch with Privy + Solana

### Overview

Build a clean, complete wallet system integrated with Privy SDK for the WhAiLe DEX. This involves 6 files: env config, Privy provider wrapper, new wallet context, header updates, My Wallet panel, and unlock modal.

### Current State

- No `VITE_PRIVY_APP_ID` in `.env` (needs adding with known ID `cmme0uzjx001b0cgt2hcb023n`)
- No Privy provider wrapper exists (was deleted)
- `UnifiedWalletContext.tsx` is a stub with static null values — used by ~39 files
- Header has no wallet UI elements currently
- `@privy-io/react-auth` and `@solana/web3.js` are already installed

### Implementation Steps

#### 1. Add Privy App ID to `.env`
Add `VITE_PRIVY_APP_ID="cmme0uzjx001b0cgt2hcb023n"` to the env file.

#### 2. Create `src/components/app/PrivyWrapper.tsx`
- Wrap children in `PrivyProvider` with config:
  - `appId` from env
  - `loginMethods: ['email', 'google']`
  - `embeddedWallets.solana.createOnLogin: 'all-users'`
  - `walletChainType: 'solana-only'`
- Wrap in `AppProviders.tsx` as the outermost provider (outside BrowserRouter won't work since Privy doesn't need router — place it around the entire tree in `App.tsx` or inside `AppProviders` as outermost).

#### 3. Rewrite `src/contexts/UnifiedWalletContext.tsx`
Replace the stub with a real implementation that:
- Uses `usePrivy()` for `authenticated`, `login`, `logout`, `user`
- Uses `useSolanaWallets()` for `wallets[0]?.address`
- Implements retry (3 attempts, 2s interval) to resolve Solana address after login
- Fetches SOL balance via `@solana/web3.js` Connection + `getBalance()` using `VITE_SOLANA_RPC_URL`
- Fetches SPL token balances via `getTokenAccountsByOwner`
- Exposes: `isAuthenticated`, `walletAddress`, `solBalance`, `tokens`, `isLocked`, `login()`, `logout()`, `lock()`, `unlock()`
- **Maintains backward compatibility**: keeps `isConnected`, `address`, `isWalletLocked`, etc. mapped from new values so the 39 dependent files don't break

#### 4. Update `src/components/layout/Header.tsx`
Add wallet UI section between the title and nav buttons:
- **Not logged in**: "Whaile Wallet" button → calls `login()`
- **Locked**: "Whaile Wallet" button with lock icon → opens unlock modal
- **Logged in**: Abbreviated address (4...4) + Solana indicator + "My Wallet" button
- Address click opens dropdown with Settings + Sair options
- No changes to existing header visual structure (nav buttons, title, etc.)

#### 5. Create `src/components/wallet/MyWalletPanel.tsx`
A dialog/sheet that shows:
- Full Solana address + copy button
- Real SOL balance from context
- Token list from context
- "Bloquear carteira" button → calls `lock()`
- "Conectar wallet externa" button → opens Privy modal for external wallets

#### 6. Create `src/components/wallet/UnlockModal.tsx`
Simple confirmation dialog:
- Title: "Sua carteira está bloqueada"
- Text: "Deseja desbloquear sua carteira Whaile?"
- Buttons: "Cancelar" / "Desbloquear"
- On confirm → calls `unlock()`

### Files to Create/Edit

| File | Action |
|------|--------|
| `.env` | Add VITE_PRIVY_APP_ID |
| `src/components/app/PrivyWrapper.tsx` | Create — Privy provider |
| `src/components/app/AppProviders.tsx` | Edit — add PrivyWrapper |
| `src/contexts/UnifiedWalletContext.tsx` | Rewrite — real Privy+Solana logic |
| `src/components/layout/Header.tsx` | Edit — add wallet UI states |
| `src/components/wallet/MyWalletPanel.tsx` | Create — wallet dashboard panel |
| `src/components/wallet/UnlockModal.tsx` | Create — lock confirmation dialog |

### Key Decisions

- Reuse `UnifiedWalletContext` (not create a new context) to avoid breaking 39+ files that import `useUnifiedWallet`
- Map new fields (`isAuthenticated` → `isConnected`, `walletAddress` → `address`) for backward compat
- All data is real (Privy auth + Solana RPC) — zero mock data
- Portuguese labels throughout UI

