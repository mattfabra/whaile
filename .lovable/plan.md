

# Privy + MetaMask Wallet Integration Plan

## Current State
- Privy was previously removed entirely from the codebase. No `PrivyProvider`, no `PrivyWalletContext` exists.
- MetaMask connection works via `WalletConnectionContext` using `window.ethereum`.
- `UnifiedWalletContext` only supports `WalletType = 'external' | null`.
- Header shows auth-based UI (login/logout via Supabase) rather than wallet-based UI.
- The `@privy-io/react-auth` package is still installed.

## What Will Be Built

### 1. Privy Provider Setup
Create `src/components/app/PrivyWrapper.tsx`:
- Wrap the app with `PrivyProvider` using app ID `cmme0uzjx001b0cgt2hcb023n`
- Configure `loginMethods: ['email', 'google']`
- Configure `embeddedWallets: { createOnLogin: 'users-without-wallets' }`
- No environment checks or iframe restrictions -- it must work everywhere

### 2. Privy Wallet Context
Create `src/contexts/PrivyWalletContext.tsx`:
- Expose `{ login, logout, isAuthenticated, address, ready, user }` from `usePrivy()`
- Use `useWallets()` from Privy to get the embedded wallet and its provider/signer
- Provide a `createWallet` function that calls `login()` from Privy
- Convert the Privy embedded wallet's provider to an `ethers.BrowserProvider` + signer for compatibility with existing hooks

### 3. Unified Wallet Context Update
Update `UnifiedWalletContext.tsx`:
- Extend `WalletType` to `'whaile' | 'external' | null`
- Accept Privy wallet props (address, signer, isConnected) alongside external wallet props
- Priority: if user has a Privy (WhAiLe) wallet active, use it; if external connected, use external
- Dispatch `wallet-type-changed` event on transitions

### 4. AppProviders Update
Update `AppProviders.tsx`:
- Wrap everything with `PrivyWrapper` at the outermost level
- Pass Privy wallet data into `UnifiedWalletProvider`

### 5. Header Redesign
Update `Header.tsx` to follow the spec:
- **Not connected**: Show `[Create Wallet]` and `[Connect Wallet]` buttons
- **Connected**: Show `[Address (truncated)]`, `[NetworkSwitcher]`, `[My Wallet]` button
- Remove dependency on Supabase auth for wallet UI (keep auth for user profile features separately)

### 6. WalletOnboarding Dialog
Rewrite `WalletOnboarding.tsx`:
- Two clear options: "Criar WhAiLe Wallet" (triggers Privy `login()`) and "Conectar MetaMask" (triggers `window.ethereum` connection)
- No iframe checks, no "open in new tab" messages
- Clean error handling with toast notifications

### 7. Wallet Page (My Wallet)
Update `Wallet.tsx`:
- When not connected: show Create Wallet + Connect Wallet buttons
- When connected: show full dashboard with wallet summary, assets, DeFi positions tabs, quick action buttons (Swap, Add Liquidity, Stake, Farm), and transaction history
- Show network selector in the wallet summary area

### 8. Network Switcher Behavior
- For **external wallets** (MetaMask): call `wallet_switchEthereumChain` / `wallet_addEthereumChain` on `window.ethereum`
- For **WhAiLe wallets** (Privy): update session network state via NetworkContext
- Only show when user is connected

### 9. WalletGate (Earn) Update
Update `WalletGate.tsx` to show both Create and Connect options.

## Files to Create
- `src/components/app/PrivyWrapper.tsx`
- `src/contexts/PrivyWalletContext.tsx`

## Files to Modify
- `src/components/app/AppProviders.tsx`
- `src/contexts/UnifiedWalletContext.tsx`
- `src/components/layout/Header.tsx`
- `src/components/wallet/WalletOnboarding.tsx`
- `src/components/wallet/WalletButton.tsx`
- `src/components/wallet/WalletSelector.tsx`
- `src/components/wallet/NetworkSwitcher.tsx`
- `src/components/earn/WalletGate.tsx`
- `src/pages/Wallet.tsx`

## Key Technical Decisions
- Privy's `login()` handles its own modal/UI -- we just call it, no need for custom auth forms
- The `@privy-io/react-auth` package is already installed, no new dependencies needed
- App ID is public/publishable, safe to hardcode
- No iframe or environment restrictions on the Privy flow

