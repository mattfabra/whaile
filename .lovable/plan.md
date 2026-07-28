## Diagnóstico

O cache otimista que fizemos **está funcionando**, mas foi salvo em `sessionStorage`. `sessionStorage` é apagado quando:

- Você fecha a aba e abre a Whaile de novo (nova sessão).
- Em alguns casos de "hard reload" / abrir em nova aba.

Resultado: no primeiro carregamento de cada sessão o cache está vazio e você espera todos os hooks (preços + staking + farming + kamino + ondo + paxg + syrup + liquidez) resolverem antes do número grande e do gráfico aparecerem — daí os ~5s.

Além disso, `usePortfolioCalculations` só marca `isReady=true` quando **todos** os preços dos assets com saldo estão disponíveis. Em cold start isso trava a UI até o `useCryptoPrices` popular.

## Solução (UI-only, zero risco operacional)

Manter o cache exatamente com a mesma semântica (leitura só para pintar UI, nunca lido por fluxos de operação), mas com duas mudanças:

### 1. Trocar `sessionStorage` por `localStorage` em `src/utils/portfolioCache.ts`
- Persiste entre sessões / reloads / novas abas.
- Mesmas chaves por wallet, mesma invalidação nos eventos de transação (`transaction-complete`, `swap-completed`, `dex-swap-success`, `portfolio-updated`).
- TTL aumentado de 5 min para **30 min** (tempo suficiente para render instantâneo; refresh em background sobrescreve com valor fresco em ~1-2s).

### 2. Não voltar para skeleton se já temos valor pintado
`usePortfolioCalculations` e `usePortfolioValueHistory` já têm essa lógica, mas vamos endurecer:
- Se `seed` existe, **nunca** setar `isReady=false` durante o recompute, mesmo que preços estejam faltando temporariamente. O valor cached fica até o fresco chegar.
- `PortfolioSummary` já usa `isLoading` combinado — vamos garantir que ele leve em conta a presença do seed do gráfico para não mostrar spinner sobre a linha já desenhada.

### 3. Persistir imediatamente no primeiro cálculo bem-sucedido
Hoje o cache é escrito no fim do effect. Vamos garantir que também escreva assim que `portfolioValue` mudar para um número finito > 0, para que mesmo uma navegação rápida capture o valor mais recente.

## O que NÃO vamos mexer

- Nenhum fluxo de operação (Alfred, swaps, staking, RWA, liquidez, lending).
- Nenhum hook de RPC / Helius / Jupiter.
- Nenhuma lógica de cálculo de saldos on-chain.
- Nenhum provider global novo.

Só UI/cache — o pior caso possível é o valor "piscar" uma vez se você fizer uma operação em outra aba, e mesmo isso já é coberto pelos eventos de invalidação.

## Resultado esperado

- Cold start (nova aba, reload duro): número grande + gráfico aparecem **instantâneos** com o último valor conhecido (até 30 min atrás), e são substituídos pelo valor fresco em background.
- Trocar de página e voltar: instantâneo (já é hoje via sessionStorage, continua igual).
- Após operação: cache é limpo, próximo mount recalcula do zero — comportamento intencional para não mostrar valor obsoleto após swap.

## Arquivos a alterar

- `src/utils/portfolioCache.ts` — trocar storage e TTL.
- `src/components/portfolio/hooks/usePortfolioCalculations.ts` — reforçar "não voltar pro skeleton se tem seed".
- `src/hooks/usePortfolioValueHistory.ts` — mesma proteção no chart.
