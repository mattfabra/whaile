
# Substituir MoonPay pelo Onramp do Privy

## Objetivo
Trocar o fluxo atual de "Adicionar fundos" (MoonPay via edge function assinada) pelo onramp nativo do Privy usando o hook `useFundWallet` do `@privy-io/react-auth/solana`, que já suporta BRL e providers como Stripe/Meld/MoonPay/Coinbase agregados pelo Privy.

## Mudanças

### 1. `src/components/onramp/AddFundsModal.tsx` (reescrever)
- Remover chamada `fetch('/functions/v1/moonpay-session')` e todo estado de `url`, `env`, `error`, `loading`, `signature`.
- Usar `useFundWallet` do Privy Solana:
  ```ts
  import { useFundWallet } from '@privy-io/react-auth/solana';
  ```
- Manter o seletor de token (SOL / USDC / USDT) e o endereço de destino (walletAddress ativo — funciona tanto para Whaile Wallet quanto external).
- Ao clicar "Abrir onramp", chamar `fundWallet(walletAddress, { amount, asset, defaultFundingMethod: 'card', card: { preferredProvider: 'moonpay' } })` (ou deixar Privy escolher). Fechar modal em seguida.
- Remover o card "SANDBOX" e instruções de cartão de teste do MoonPay.

### 2. `src/components/onramp/AddFundsButton.tsx`
- Sem mudanças estruturais; continua abrindo o modal. Validação de `walletAddress` mantida.

### 3. Limpeza de MoonPay
- Deletar `supabase/functions/moonpay-session/` (edge function não é mais chamada).
- Deletar `supabase/functions/moonpay-webhook/` se não houver outra dependência (verificar refs primeiro; se houver tracking de compras persistido, manter apenas o webhook e remover a session function).
- Remover secrets do MoonPay via UI depois (mencionar ao usuário — não vou remover programaticamente).
- Remover entradas de `moonpay-session` / `moonpay-webhook` de `supabase/config.toml` se existirem.

### 4. Privy config
- Confirmar em `PrivyWrapper.tsx` que o `PrivyProvider` está configurado. Nenhuma mudança de código necessária se o onramp já foi habilitado no dashboard do Privy (você já fez).
- O hook `useFundWallet` funciona automaticamente com a wallet ativa (Privy embedded ou external conectada via Privy).

## Notas técnicas
- `useFundWallet` do Privy Solana aceita `asset: 'native-currency' | 'USDC'`. USDT talvez não seja suportado nativo — se não for, remover USDT do seletor ou manter só SOL/USDC.
- O onramp abre em modal nativo do Privy (não precisa popup nem iframe próprio).
- Funciona igual para Whaile Wallet (embedded) e wallet externa conectada via Privy.

## Fora de escopo
- Não mexer em nenhum outro fluxo de trading/swap/staking.
- Não remover secrets automaticamente (você faz em Project Settings depois).

## Verificação
- Typecheck após as mudanças.
- Testar clique em "Adicionar fundos" no header — deve abrir modal do Privy com opções de pagamento em BRL.
