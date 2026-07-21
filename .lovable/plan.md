## Problema
Ao conectar wallet externa (Phantom etc.), o Privy popula `wallets[]` mas **não** define `authenticated = true` (isso só acontece com login por email/Google). Em `UnifiedWalletContext.tsx` a resolução de endereço tem um gate `if (!authenticated) return;`, então `externalAddress` fica `null`, `activeAddress` fica `null`, e o `Header` cai no ramo "desconectado" mostrando de novo os botões de conectar.

## Mudanças

### 1. `src/contexts/UnifiedWalletContext.tsx`
- No effect de resolução de endereço (~L207‑252): remover o retorno antecipado por `!authenticated`. Passar a rodar sempre que `ready`. `externalAddress` é atribuído com base em `wallets[]` mesmo sem `authenticated`. `privyAddress` continua exigindo `authenticated` (embedded só existe pós‑login).
- `isConnected` passa a ser `!!activeAddress` (já é, mas hoje `activeAddress` depende do gate).
- Ajustar `fetchBalances`: o ramo que zera saldo deve olhar `!activeAddress`, não `!authenticated`.
- `logout()`: quando não há sessão Privy autenticada mas há wallet externa, chamar `disconnect()` na entrada de `wallets` com `walletClientType !== 'privy'` (fallback) além do `privyLogout()`; limpar `externalAddress` como já faz.

### 2. `src/components/layout/Header.tsx`
- Trocar a condição de renderização (L125) de `!isAuthenticated` para `!isConnected`. O ramo "conectado" (Solana pill + endereço + Add Funds + My Wallet) passa a valer para wallet externa também.
- Nenhuma outra mudança visual — o mesmo `walletAddress` do contexto já é exibido.

## Verificação
- Conectar Phantom sem logar: header muda para o layout conectado com o endereço da Phantom; My Wallet abre normal.
- Botão "Sair" no dropdown do endereço desconecta a externa e volta ao estado inicial.
- Login Privy (Whaile Wallet) continua idêntico ao de hoje.

## Fora de escopo
`MyWalletPanel`, `AddFundsButton`, assinatura, fluxo de balances, e config do Privy — nada muda.
