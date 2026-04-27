Plano de correção

1. Corrigir o estado de prontidão da Wallet Whaile
- Ajustar `src/contexts/UnifiedWalletContext.tsx` para `isWalletReady` não depender apenas de `wallets.length`.
- Considerar pronta quando Privy estiver `ready`, usuário autenticado, existir `activeAddress` Solana e a carteira correspondente já tiver um método de assinatura disponível.
- Criar uma checagem mais robusta usando a wallet resolvida por endereço ativo, incluindo `provider.signTransaction`, `getProvider`, `signTransaction` ou wallet Privy conectável.
- Manter a exclusão mútua Whaile vs externa sem alterar outras telas.

2. Evitar “Aguardando carteira...” infinito no resgate
- Atualizar `src/components/earn/Posicoes.tsx` e `src/components/earn/LiquidityWithdrawDialog.tsx` para o botão depender do readiness robusto.
- Se o endereço já existe mas a assinatura ainda está hidratando, mostrar estado temporário somente até o contexto resolver, não bloquear indefinidamente por `wallets.length` vazio.
- Preservar o botão “Resgatar tudo” funcional assim que a Wallet Whaile estiver assinável.

3. Fazer o resgate aguardar a wallet certa antes de chamar o SDK
- Ajustar `src/hooks/useMeteoraLiquidity.ts` para aguardar uma `signTransaction` realmente funcional por até 10s antes de chamar `removeLiquidityFromPool`.
- Se a wallet ainda não estiver assinável, retornar `false` com toast amigável, sem expor “Carteira Whaile (Privy) ainda inicializando”.
- Não alterar SDK Meteora, discovery hook nem agregação on-chain.

4. Somar posição de liquidez ao Portfolio Value de forma estável
- Corrigir `src/hooks/positions/usePositionsSnapshot.ts` para usar `onChainPositions` como fonte primária também no snapshot, incluindo posições sem linha Supabase.
- Incluir fees (`feeA`/`feeB`) no cálculo de rendimento da liquidez quando disponíveis.
- Garantir que `src/components/portfolio/PortfolioSummary.tsx` receba esse valor atualizado em `extraPositionsUsd`, evitando duplicidade e mantendo liquidez + farming somados ao Portfolio Value.

5. Corrigir loop de renderização relacionado ao portfólio
- Ajustar `src/components/portfolio/hooks/usePortfolioCalculations.ts` para evitar dependências instáveis no `useEffect` causadas por funções recriadas a cada render.
- Isso deve eliminar o aviso “Maximum update depth exceeded” visto em `AssetDistribution/Portfolio` e estabilizar o cálculo do valor total.

6. Validar
- Rodar checagem TypeScript/build.
- Confirmar que o botão deixa de ficar eternamente em “Aguardando carteira...”.
- Confirmar que a posição USDT/USDC (~US$ 1,97) entra no Portfolio Value e segue aparecendo em Posições com botão “Resgatar tudo”.