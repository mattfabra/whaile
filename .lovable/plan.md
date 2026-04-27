## Objetivo

Eliminar o erro "Sua carteira ainda está conectando" e o botão travado em "Aguardando carteira..." quando a wallet já está conectada. A regra passa a ser: **se `address` existe e `signTransaction` é uma função, a wallet está pronta** — sem checar `privy.ready`, `wallets.length`, providers ou `isWalletReady` derivado.

## Mudanças

### 1. `src/hooks/useMeteoraLiquidity.ts` — desacoplar do `isWalletReady`

No `withdraw` (linha ~481):
- Remover `isWalletReady` da condição de espera e das deps do `useCallback`.
- Loop curto (até 5s) apenas para `address` e `signTransaction`.
- Se ainda faltar `signTransaction`, mensagem neutra ("Função de assinatura não disponível. Tente novamente.").

```ts
const waitStart = Date.now();
while ((!address || typeof signTransaction !== 'function') && Date.now() - waitStart < 5000) {
  await new Promise((r) => setTimeout(r, 200));
}
if (!address || typeof signTransaction !== 'function') {
  toast.error('Função de assinatura não disponível. Tente novamente.');
  return false;
}
```

Aplicar o mesmo no `deposit` (linha ~437) por consistência. Remover `isWalletReady` do destructure de `useUnifiedWallet()` neste hook (linha 91) — não é mais necessário aqui.

### 2. `src/components/earn/Posicoes.tsx` — readiness simples

- Substituir `isWalletReady` vindo do contexto por:
  ```ts
  const { address, signTransaction, isAuthenticated, login } = useUnifiedWallet();
  const isWalletReady = !!address && typeof signTransaction === 'function';
  ```
- Botão "Resgatar tudo" da seção Liquidez (linhas ~252-258) usa esse `isWalletReady` local.
- Passar o mesmo para `<LiquidityWithdrawDialog isWalletReady={isWalletReady} />`.

### 3. `src/components/earn/LiquidityWithdrawDialog.tsx`

Sem mudança estrutural — já recebe `isWalletReady` por prop. Apenas garantir que o label "Aguardando carteira..." só aparece quando a prop for explicitamente `false`.

### 4. `src/services/solana/signTransaction.ts` — mensagem neutra

Substituir a string "Sua carteira ainda está conectando..." (linha 193) por "Função de assinatura indisponível no momento. Tente novamente." A função já tenta múltiplos providers; se nada funcionar, é falha real do signer, não estado de conexão.

## Não mexer

- `UnifiedWalletContext.tsx` (`isWalletReady` continua exportado para outros consumidores; só deixamos de depender dele em Liquidez).
- Lógica de descoberta on-chain, agregação de portfolio, hooks de staking/farming.
- Qualquer outra tela.

## Validação

- Build TS sem erros.
- Com wallet Privy conectada, botão "Resgatar tudo" da posição USDT/USDC habilita imediatamente.
- Clique aciona o fluxo de assinatura sem nunca exibir "Sua carteira ainda está conectando".
