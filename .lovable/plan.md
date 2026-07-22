## Problema

O gráfico da Home mostra apenas um ponto (bolinha) em vez de uma linha. Motivo confirmado nos logs:

```
📊 No transactions: showing only today's point
📊 PortfolioLineChart rendering with 6 data points  ← veio do cache antigo
```

O hook `usePortfolioChartData.ts` só desenha linha quando existe histórico de transações. Como as transações on-chain não estão sendo indexadas para esse gráfico, ele sempre cai no ramo "1 ponto" e o `PortfolioLineChart` renderiza a bolinha + texto "Começou a acompanhar hoje" (linhas 45–58).

## Objetivo

Ter uma linha real de evolução do portfólio nos últimos 7 dias, sempre que o usuário tiver saldo, sem depender do histórico de transações.

## Abordagem

Trocar a geração baseada em transações por um cálculo **mark-to-market retroativo**: assumir que as posições atuais foram mantidas nos últimos 7 dias e reavaliá-las com preços históricos reais.

### Passos

1. **Novo utilitário `fetchHistoricalPrices(symbols, days=7)`** em `src/services/crypto/priceHistory.ts`
   - Usa CoinGecko `/coins/{id}/market_chart?vs_currency=usd&days=7&interval=daily` para tokens mapeados (SOL, BTC, ETH, USDC, USDT, bSOL, jitoSOL, USDY, PAXG).
   - Para xStocks e tokens sem histórico: usa preço atual como valor constante em todos os dias (linha flat naquela parcela).
   - Cache em memória por 10 min para evitar throttling.

2. **Reescrever `usePortfolioChartData.ts`**
   - Manter a assinatura (`assets`, `transactions`, `portfolioValue`).
   - Se `portfolioValue > 0` e `assets.length > 0`:
     - Buscar histórico de 7 dias.
     - Para cada dia D (D-6 … D-0): `value(D) = Σ (asset.amount × price(asset, D))`.
     - Último ponto = `portfolioValue` atual (garante alinhamento com o número do topo).
   - Fallback: se a chamada falhar, mostra flat line de 7 pontos com o valor atual (já é melhor que 1 ponto isolado).
   - Ignorar `transactions` para o desenho da linha (segue exposto pra futuro, mas não bloqueia).

3. **Cache localStorage**
   - Reaproveita chaves atuais, TTL 5 min; digest passa a considerar `portfolioValue + assets.map(a => a.symbol+a.amount)`.

4. **`PortfolioLineChart.tsx`**
   - Nenhuma mudança de layout. Como sempre virão ≥ 2 pontos, o ramo "single-point" (linhas 45–58) deixa de aparecer no fluxo normal — mantido só como salvaguarda.

## Fora de escopo

- Não mexer em nada de operações on-chain (swap, staking, liquidez, RWA, lending).
- Não mudar cores, layout ou tooltip.
- Não tocar em Alfred, wallet ou preços spot.

## Detalhes técnicos

Arquivos:
- Criar: `src/services/crypto/priceHistory.ts`
- Editar: `src/components/portfolio/hooks/usePortfolioChartData.ts`
- (Sem edição): `PortfolioLineChart.tsx`, `PortfolioChartSection.tsx`

Mapeamento CoinGecko ids reutiliza o que já existe em `src/services/crypto/coingeckoIds.ts` (se não existir, adiciono um mapa mínimo local no utilitário).
