

# First-Access Flow Restructuring Plan

## Summary
Restructure the onboarding to follow: Questionnaire → Privy Account Creation → Social Profile (username + avatar) → Dashboard. The build output shown is a successful build (not an error), so we proceed with the feature work.

## Current State
- Onboarding flow exists: Welcome → 3 questions → PersonalizationStep (name + emoji) → WalletOnboarding dialog
- PersonalizationStep currently creates an anonymous Supabase user (wrong -- should use Privy)
- Username has no validation rules (min/max, allowed chars, uniqueness)
- Flow order is: questions → personalization → wallet (needs to be: questions → Privy account → social profile)

## Changes

### 1. Reorder OnboardingFlow Steps
**File: `src/components/onboarding/OnboardingFlow.tsx`**
- After questionnaire completes, show **Privy account creation** step (not personalization)
- New step order: `showWelcome` → questions → `showAccountCreation` → `showPersonalization` → complete
- Remove anonymous Supabase user creation from `handlePersonalizationComplete`
- Instead, the Privy login creates the account + wallet automatically
- After Privy auth succeeds, transition to social profile step
- After social profile is filled, save to Supabase profiles table using the Privy-authenticated user

### 2. Create Account Creation Step Component
**New file: `src/components/onboarding/AccountCreationStep.tsx`**
- Full-screen step with message: "Crie sua conta Whaile para começar"
- Two buttons: "Criar com Email" and "Criar com Google" (both call `privyLogin()`)
- Listen to Privy `isAuthenticated` + `address` to detect completion
- On success, auto-advance to social profile step
- Show the WhAiLe Wallet address briefly as confirmation

### 3. Update PersonalizationStep with Username Validation
**File: `src/components/onboarding/PersonalizationStep.tsx`**
- Rename "Nome de Exibição" to "Nome de Usuário" (username)
- Add validation rules: 3-20 chars, only `[a-zA-Z0-9_]`, no spaces
- Show real-time validation feedback
- Check username uniqueness against Supabase `profiles.username`
- Keep the emoji/avatar selection as-is
- On submit, save to Supabase `profiles` table (using Privy user ID mapped to Supabase)

### 4. Profile Saving Logic
**File: `src/components/onboarding/OnboardingFlow.tsx`**
- After personalization completes, upsert into `profiles` table:
  - `username`, `avatar_url` (emoji), `display_name`, `wallet_address` (from Privy), `preferences.userLevel`
- The Supabase user association: since the user authenticated via Privy (not Supabase auth), we'll need to either:
  - Create a Supabase session via the existing `AuthContext` linking, OR
  - Use the Privy user ID as a reference in the profile
- Mark onboarding as complete in localStorage + profile preferences

### 5. Header Wallet Lock/Disconnect Logic
**File: `src/components/layout/Header.tsx`**
- When connected via WhAiLe Wallet and user connects MetaMask: disconnect WhAiLe, activate external
- When connected via external and user creates WhAiLe Wallet: disconnect external, activate WhAiLe
- Add a "Lock" button next to the wallet address that disconnects the active wallet (calls `privyLogout()` or disconnects MetaMask)
- Only one wallet active at a time (mutual exclusion)

### 6. UnifiedWalletContext Mutual Exclusion
**File: `src/contexts/UnifiedWalletContext.tsx`**
- Add `disconnectWallet()` function that clears the active wallet
- When switching from whaile→external or external→whaile, automatically disconnect the other
- Add `lockWallet()` that disconnects both and clears state

### 7. Connect Wallet in Header (Post-Login)
**File: `src/components/layout/Header.tsx`**
- When user is authenticated (has WhAiLe account) but wallet is locked/disconnected, show:
  - "WhAiLe Wallet" button (reconnect Privy)
  - "Connect Wallet" button (MetaMask)
- When connected, show: `[Address] [Network] [Lock] [My Wallet]`

## Files to Create
- `src/components/onboarding/AccountCreationStep.tsx`

## Files to Modify
- `src/components/onboarding/OnboardingFlow.tsx` (reorder steps, remove anonymous auth)
- `src/components/onboarding/PersonalizationStep.tsx` (username validation, rules)
- `src/components/layout/Header.tsx` (lock button, mutual exclusion UI)
- `src/contexts/UnifiedWalletContext.tsx` (lock/disconnect, mutual exclusion)

## Database
- No schema changes needed. The existing `profiles` table already has `username`, `display_name`, `wallet_address`, `preferences` (jsonb), and `avatar_url` columns.
- Username uniqueness will be checked via a query before insert (a unique constraint on `username` column would be ideal but can be added as a migration).

