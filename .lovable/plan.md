
Objetivo: corrigir 3 frentes sem quebrar o restante do fluxo on-chain:
1) todo token SPL com saldo real precisa aparecer na Whaile, incluindo jitoSOL;
2) a aba Posições precisa refletir apenas posições ativas e zerar corretamente após resgate;
3) o card Portfolio Value deve usar “$” em vez de “R$”.

O que encontrei no código:
- O saldo exibido em My Wallet, Personal Portfolio e parte do Earn nasce de `UnifiedWalletContext.fetchBalances`.
- Hoje esse fetch depende de `parsedInfo.tokenAmount.uiAmount` e descarta o token se esse campo vier falsy/null. Isso é frágil para SPLs; o caminho robusto é usar `uiAmountString`/`amount` + `decimals`.
- Como `useOnchainAssets`, `MyWalletPanel` e `PersonalPortfolio` já aceitariam 0.081 jitoSOL pelos thresholds atuais, o problema está antes: descoberta/agregação do token, não no render.
- Em `useEarnPositions`, os cards de staking continuam existindo se `stakingSnapshot.*Deposited > 0`, mesmo depois de resgate total.
- Pior: o hook prioriza `staking_positions.total_deposited_sol`, mas no resgate o sistema só grava linha negativa em `staking_deposits`; ele não baixa o snapshot principal. Resultado: posição “fantasma”.
- O Portfolio Value continua em BRL porque `PortfolioSummary` usa `formatBrazilianCurrency`, enquanto o header já tenta trocar `R$` por `$` só em partes do card.

Plano de correção:
1. Tornar leitura de tokens on-chain robusta e genérica
- Reescrever a extração em `UnifiedWalletContext.fetchBalances` para usar:
  - `tokenAmount.uiAmountString` como fonte principal;
  - fallback em `tokenAmount.amount / 10^decimals`;
  - agregação por mint somando múltiplas token accounts.
- Manter suporte a `TOKEN_PROGRAM_ID` e `TOKEN_2022_PROGRAM_ID`.
- Não filtrar por `uiAmount` numérico; filtrar apenas quando o valor calculado final for `<= 0`.
- Preservar resolução de nome/símbolo via `SOLANA_KNOWN_TOKENS` + Jupiter cache, garantindo:
  - mint `J1toso...` => símbolo `jitoSOL`
  - nome `Jito Staked SOL`
- Com isso, qualquer SPL com saldo > 0 passa a aparecer em My Wallet e Personal Portfolio, inclusive o restante de jitoSOL.

2. Corrigir a lógica de “posição ativa” no Earn
- Ajustar `useEarnPositions` para considerar posição de staking ativa apenas quando existir saldo on-chain real (`tokenBalance` ou `currentSolEquivalent` acima de um epsilon).
- Parar de usar `stakingSnapshot.deposited > 0` sozinho como critério para renderizar card.
- Recalcular “total investido” apenas com posições ativas.

3. Consertar a persistência após resgate
- Refatorar a leitura do histórico de staking em `useEarnPositions`:
  - ler `staking_positions` e `staking_deposits` juntos;
  - usar um “base depositado” retroativo apenas quando necessário;
  - aplicar o ledger líquido (`depósitos - resgates`) por cima desse base.
- Resultado esperado:
  - resgate parcial reduz o total investido da posição ativa;
  - resgate total zera o investido;
  - card some automaticamente quando o saldo on-chain zera.

4. Simplificar o resumo de Posições
- Em `EarnPositions.tsx`, remover do topo:
  - “Saldo atual”
  - “Rendimento estimado hoje”
- Deixar somente “Total investido”, calculado com base nas posições ativas do momento.
- Quando tudo for resgatado, o valor vai para zero e a tela mostra o empty state.

5. Ajustar o card de staking para o novo comportamento
- Em `StakingPositionCard.tsx`, simplificar os detalhes para não depender de métricas que podem confundir após resgates.
- Priorizar:
  - título
  - total investido
  - data
  - ação de resgatar / depositar mais
- O card deve desaparecer quando a posição deixar de ser ativa.

6. Padronizar Portfolio Value em dólar
- Trocar o formatter compartilhado de `PortfolioSummary`/`portfolioFormatters.ts` para formato USD visual:
  - símbolo `$`
  - separador decimal pt-BR, como você pediu: `$5,21`
- Remover a inconsistência entre `PortfolioSummary` e `PortfolioValueHeader`, para o valor principal e breakdown seguirem o mesmo padrão.

Arquivos que pretendo ajustar:
- `src/contexts/UnifiedWalletContext.tsx`
- `src/hooks/useOnchainAssets.ts`
- `src/hooks/useEarnPositions.ts`
- `src/components/earn/EarnPositions.tsx`
- `src/components/earn/StakingPositionCard.tsx`
- `src/components/portfolio/utils/portfolioFormatters.ts`
- `src/components/portfolio/PortfolioSummary.tsx`
- opcionalmente `src/components/portfolio/PortfolioValueHeader.tsx` para remover formatter duplicado

Validação que vou fazer na implementação:
- jitoSOL com saldo 0.081 no on-chain aparece em My Wallet e Personal Portfolio com nome/símbolo corretos;
- se existir saldo residual de jitoSOL, o usuário consegue entrar em Earn e resgatar;
- após resgate total, o card da posição some;
- após resgate parcial, o card continua, mas com total investido atualizado;
- em Posições, o topo mostra só “Total investido”;
- em Portfolio Value, o formato passa de `R$ 5,21` para `$5,21`.
