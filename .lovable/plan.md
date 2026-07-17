
# Gráfico do Portfolio Value — 7d / 30d / 90d

## Objetivo
O card já existe em `PortfolioSummary` mas o `usePortfolioChartData` gera pontos "estimados" (interpolação linear de transações), o que resulta em curva pouco fiel e frequentemente vazia. Vamos substituí-lo por um histórico real baseado em **snapshots diários** do portfolio_value do usuário, e adicionar um seletor de período (7 / 30 / 90 dias) abaixo do gráfico.

## Como o histórico será construído

Precisamos persistir 1 ponto por dia por usuário. Sem isso, qualquer gráfico "para trás" é chute.

Nova tabela no Supabase:

```
public.portfolio_value_snapshots
  id uuid pk
  user_id uuid (auth.uid())
  wallet_address text
  snapshot_date date        -- unique por (user_id, wallet_address, snapshot_date)
  total_value_usd numeric
  total_value_brl numeric
  created_at timestamptz
```

RLS: usuário só lê/escreve os próprios snapshots. GRANTs padrão para `authenticated` + `service_role` conforme padrão do projeto.

Um hook `usePortfolioValueHistory(period)` cuida de:
1. Ao montar / a cada mudança de `portfolioValue` estável (debounced ~5s), fazer `upsert` do snapshot do dia atual (`onConflict: user_id,wallet_address,snapshot_date`). Assim o valor do dia sempre reflete o último portfolio_value calculado.
2. Fazer `select` dos últimos N dias (7/30/90) filtrando por wallet ativa.
3. Preencher lacunas de dias sem snapshot com o último valor conhecido (forward-fill), garantindo curva contínua.
4. Sempre garantir que o último ponto = `portfolioValue` atual (live), mesmo antes do upsert persistir.

## UI

- `PortfolioChartSection` recebe `period` e `onPeriodChange`.
- Abaixo do gráfico, um `ToggleGroup` compacto com três botões: **7 dias · 30 dias · 90 dias** (default 30). Estilo consistente com os outros toggles do projeto (shadcn `ToggleGroup` `variant="outline"` `size="sm"`).
- Formato do label X muda por período: `dd/MM` em 7d e 30d, `MMM/yy` em 90d (menos densidade).
- Se ainda não houver snapshots suficientes (usuário novo), mostrar o ponto de hoje + mensagem sutil: "Histórico começa a partir do primeiro aporte" (mantém a mensagem já existente para portfolio zerado).

## Arquivos que serão tocados

- `supabase/migrations/<novo>.sql` — tabela + RLS + grants.
- `src/hooks/usePortfolioValueHistory.ts` — novo hook (upsert diário + leitura por período + forward-fill).
- `src/components/portfolio/PortfolioSummary.tsx` — troca `usePortfolioChartData` por `usePortfolioValueHistory`, controla estado `period`.
- `src/components/portfolio/PortfolioChartSection.tsx` — recebe `period`/`onPeriodChange` e renderiza o `ToggleGroup` embaixo.
- `src/components/portfolio/PortfolioLineChart.tsx` — pequena adaptação do formato do eixo X conforme período.
- (Legado) `src/components/portfolio/hooks/usePortfolioChartData.ts` — deixado no repo mas não mais usado pelo `PortfolioSummary` (evita quebrar outros consumidores). Pode ser removido em pass posterior se ninguém mais importa.

## Fora do escopo (para não expandir)

- Não vou recomputar histórico "para trás" a partir de preços passados de cada asset — isso exigiria snapshots de saldos + preços históricos por moeda e é uma engenharia bem maior. O histórico começa a acumular a partir do momento em que o feature for publicado. Se quiser, num passo seguinte podemos backfillar usando transações + preços spot da CoinGecko, mas fica fora deste plano.
- Nenhuma mudança nos cálculos de portfolio_value, positions ou wallets.

Confirma o formato do seletor (7/30/90 dias, default 30) e que tudo bem começarmos a acumular histórico a partir de agora (sem backfill)?
