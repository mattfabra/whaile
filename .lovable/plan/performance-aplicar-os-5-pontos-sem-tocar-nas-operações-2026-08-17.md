# Performance: aplicar os 5 pontos sem tocar nas operações

Regra fixa deste plano: nenhuma lógica de operação (swap, liquidez, staking, RWA, empréstimo, Alfred) muda. Só carregamento, cache, transporte de dados e renderização.

## 1. JSON não comprimido

Hoje as edge functions respondem JSON puro, e alguns payloads são grandes (lista de tokens Jupiter, snapshots de posições, preços).

- Adicionar suporte a `gzip`/`br` nas respostas das funções mais pesadas (`jupiter-proxy`, `apy-rates`, `crypto-price-proxy`, `dex-price-oracle`) quando o cliente enviar `Accept-Encoding`.
- Enxugar os payloads: devolver só os campos que a UI usa (ex.: lista de tokens sem metadados/tags não utilizados).
- Adicionar `Cache-Control` curto nas respostas de leitura pura (preços/APY), para o browser reaproveitar em vez de refazer a chamada.

## 2. Métodos ilógicos de escrita no banco

- Mapear as escritas feitas dentro de loops ou uma por item e trocar por `insert`/`upsert` em lote (mesmos dados, mesma tabela, uma chamada).
- Remover escritas redundantes: gravações que repetem o mesmo valor já existente (cost basis, snapshots, logs de atividade) passam a só gravar quando o valor muda.
- Escritas que não bloqueiam a tela (logs, telemetria, cache de posições) passam a rodar depois do retorno da UI, não antes.

## 3. Gargalo de dependência única

Hoje várias telas dependem em série do mesmo RPC/preço: se um trava, tudo espera.

- Paralelizar buscas independentes (saldo, preços, posições) em vez de encadear `await`.
- Cada bloco da tela renderiza com o dado que já chegou, sem esperar o conjunto todo.
- Padronizar timeout curto + fallback por fonte, de modo que a falha de uma fonte não derrube o restante da página.
- Unificar os vários `setInterval` de polling (preço SOL, USD/BRL, APY, preços RWA) em um único agendador com intervalos coerentes, reduzindo requisições concorrentes.

## 4. Renderização não otimista

- Estender o cache local já existente de portfólio para hidratar a tela instantaneamente com o último estado conhecido e revalidar em segundo plano.
- Skeletons no lugar de spinners de tela cheia nos cards de portfólio, posições e carteira.
- Memoizar as listas e cards pesados (posições, distribuição de ativos, tabelas de tokens) para evitar re-render em cascata a cada tick de preço.
- Ajustar o React Query: `staleTime` maior para dados lentos (APY, lista de tokens) e revalidação em foco somente onde faz sentido.

## 5. Site não hospedado estaticamente

O app já é estático (Vite + hosting da Lovable). O que falta é o aproveitamento:

- Dividir o bundle em chunks (`manualChunks`) separando Solana/web3, gráficos e UI, para o primeiro carregamento não puxar tudo.
- Precarregar rotas críticas (Home, Investir, Carteira) e manter o resto sob lazy load.
- Remover os `console.log` de produção (hoje há centenas, incluindo no boot) via configuração de build.
- Revisar o service worker/PWA para não servir HTML velho e não cachear chamadas de dados sensíveis a tempo.

## Detalhes técnicos

- Arquivos alvo principais: `vite.config.ts` (chunks, drop de console), `src/App.tsx` (config do React Query), `src/hooks/usePortfolio*`, `src/hooks/positions/*`, `src/utils/portfolioCache.ts`, `src/services/solana/rpcCache.ts`, e as edge functions de leitura listadas acima.
- Nada em `meteoraZapIn.ts`, `meteoraLiquidity.ts`, `jupiterService.ts` (execução), `kamino-ktx`, `useSolanaSign.ts` ou no prompt do Alfred será alterado em termos de lógica de operação.
- Validação: build limpo, comparação de tamanho de bundle antes/depois, e conferência visual das telas Home, Investir, Posições e Carteira com valores idênticos aos atuais.

## Ordem sugerida

1. Bundle/chunks + remoção de logs (ganho imediato, risco baixo)
2. Renderização otimista e memoização
3. Unificação de polling e paralelização
4. Compressão e enxugamento dos payloads das edge functions
5. Escritas em lote no banco
