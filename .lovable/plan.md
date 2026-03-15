

## Plano: Assinatura de transação para Wallet Whaile (Privy) e wallets externas

### Problema atual
`solanaTransferService.ts` usa `window.solana.signTransaction` diretamente, que só funciona para wallets externas (Phantom, Backpack). Para a Wallet Whaile (embedded Privy), o provider não está em `window.solana` — está no SDK do Privy via `useWallets()`.

### Solução
Tornar `sendSolTransfer` agnóstico ao tipo de wallet, recebendo a função de assinatura como parâmetro. O componente `MyWalletPanel` determina qual wallet está ativa e passa o signer correto.

### Arquivos alterados

**1. `src/services/solana/solanaTransferService.ts`**
- Adicionar parâmetro `signTransaction: (tx: Transaction) => Promise<Transaction>` à função `sendSolTransfer`
- Remover o acesso direto a `window.solana`
- Usar o callback recebido para assinar

**2. `src/contexts/UnifiedWalletContext.tsx`**
- Expor uma função `signTransaction` no contexto que encapsula a lógica de detecção:
  - Se `walletType === 'whaile'`: buscar o Solana wallet do array `wallets` (do `useWallets()` do Privy) e usar seu provider para assinar
  - Se wallet externa: usar `window.solana.signTransaction`
- Adicionar `signTransaction` ao tipo `UnifiedWalletContextType`

**3. `src/components/wallet/MyWalletPanel.tsx`**
- Consumir `signTransaction` do contexto
- Passar para `sendSolTransfer(walletAddress, sendTo, amount, signTransaction)`

### Detalhes técnicos

Para wallets Privy embedded (v3.15+), o `useWallets()` retorna objetos com `walletClientType: 'privy'`. Para obter o provider Solana: