# Gráfico do Portfolio Value — status atual e ajustes

## Respondendo às suas perguntas

**1) A linha já era para ter aparecido?**
Ainda não. Hoje o gráfico só tem **1 ponto** salvo no banco (o snapshot de hoje, `17/07: $9.57` — aparece no console). O Recharts só desenha uma **linha** quando existem **2 pontos ou mais**. Como o histórico começou a ser gravado agora (uma linha por dia, por carteira), a linha só aparece naturalmente a partir de amanhã, quando o segundo snapshot for salvo. Nos períodos de 7/30/90 dias, os dias sem snapshot são preenchidos com o último valor conhecido (forward-fill), então assim que houver 2 dias reais, a curva aparece nos três períodos.

**2) O valor do gráfico é o mesmo do "Portfolio Value" no topo?**
Sim. O `PortfolioSummary` passa o `portfolioValue` calculado pelo `usePortfolioCalculations` (mesma fonte do card do topo: SOL + tokens on-chain + posições de staking/liquidez/farming/RWA/lending) para o `usePortfolioValueHistory`. O último ponto do gráfico é sempre "pinado" nesse valor live, e é esse mesmo número que é upsertado como snapshot de hoje.

## Ajustes propostos para melhorar a UX enquanto o histórico não acumula

1. **Mostrar um ponto/marcador visível quando houver apenas 1 dia**
   No `PortfolioLineChart`, já existe `dot={data.length <= 5 ? {...} : false}`. Vou garantir que, com 1 ponto, apareça um **ponto destacado no centro** com um rótulo pequeno "Começou a acompanhar hoje" abaixo do eixo — assim o usuário vê que está funcionando e entende que a linha começa a se formar a partir do próximo dia.

2. **Mensagem contextual no estado inicial**
   Quando `data.length === 1`, exibir uma legenda discreta acima do gráfico: *"Seu histórico começou hoje. Volte amanhã para ver a evolução."* Some quando houver 2+ pontos.

3. **Sem backfill sintético**
   Não vamos inventar valores passados (ex.: repetir o valor de hoje para trás), porque isso mostraria uma linha reta falsa e confundiria a leitura. O histórico real vai sendo construído dia a dia.

4. **Nada muda no cálculo nem no toggle 7/30/90**
   O valor exibido continua idêntico ao "Portfolio Value" do topo; o toggle continua controlando a janela de leitura.

## Arquivos afetados

- `src/components/portfolio/PortfolioLineChart.tsx` — dot destacado + legenda condicional quando `data.length === 1`.
- `src/components/portfolio/PortfolioChartSection.tsx` — pequena linha de texto contextual acima do gráfico no estado inicial.

Nenhuma mudança de schema, nenhuma mudança nos hooks de cálculo.
