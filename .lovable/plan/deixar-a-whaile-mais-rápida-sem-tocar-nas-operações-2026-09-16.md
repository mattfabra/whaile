# Deixar a Whaile mais rápida (sem tocar nas operações)

Regra fixa: nenhuma operação muda. Swap, emprestar/resgatar Kamino, staking, liquidez, RWA, saque e Alfred continuam exatamente iguais. Só mexo em carregamento, cache, agendamento de atualizações e renderização. Alfred deve saber certinhos dos rendimentos onchain e posicoes assim como os cards devem mostrar corretamente as posicoes onchain e rendimentos. 

## O que faz sentido na lista do dev

**Faz sentido e vou fazer:**

- Dividir o código em pedaços (chunks) — hoje o primeiro acesso baixa tudo de uma vez, incluindo Solana, gráficos e ícones.
- Carregamento preguiçoso de telas pesadas e adiar scripts não essenciais.
- Esqueletos de carregamento no lugar de telas em branco/rodinhas.
- Cache de respostas de API (preços, cotação, APY, lista de tokens) com prazo curto.
- Evitar re-renderizações desnecessárias nos cards de carteira, posições e distribuição.
- Unificar as atualizações automáticas: hoje há dezenas de relógios independentes disparando chamadas ao mesmo tempo — vão virar um agendador só.
- Debounce nos campos de busca de token.
- Paginar/virtualizar listas grandes (tokens, histórico).
- Comprimir imagens e minificar JS/CSS (parte já vem do build; falta conferir).
- Auditoria Lighthouse no fim, para medir.
- Remover dependências não usadas (só as comprovadamente sem uso).

**Não faz sentido aqui:**

- Load balancer e connection pooling do banco: o Supabase já faz isso; não há servidor nosso para balancear.
- Índices no banco e consultas N+1: nossas tabelas são pequenas e as telas leem quase tudo da rede Solana, não do banco. Vou conferir as consultas lentas e só criar índice se aparecer algo real.
- CDN: o site já é servido por CDN pela hospedagem.
- Cache no servidor: só nas funções de leitura pura (preço/APY), nunca em saldo, posição ou assinatura.
- Comprimir payloads de API: sim nas funções de leitura; nunca nas de operação.

## Causa provável das travadas

O ponto mais pesado hoje não é o tamanho do site: é a quantidade de chamadas simultâneas repetidas. Preço do SOL, dólar, APY, preços RWA, saldos e posições atualizam cada um no seu próprio ritmo, em 24 arquivos diferentes. Quando vários coincidem, a tela congela e a rede engasga.

## Como vou fazer

1. **Bundle**: separar Solana/web3, gráficos e interface em pedaços próprios; pré-carregar só Início, Investir e Carteira.
2. **Agendador único**: um só relógio para as atualizações de fundo, com intervalos coerentes e pausa quando a aba está em segundo plano. Atualização imediata depois de qualquer operação continua igual.
3. **Cache curto e revalidação em segundo plano**: a tela abre com o último valor conhecido e corrige sozinha. Saldos e posições continuam vindo da rede.
4. **Renderização**: esqueletos, memoização das listas e cards pesados, e listas grandes paginadas.
5. **Funções de leitura** (preço, APY, lista de tokens): compressão, resposta enxuta e cache curto. Funções de operação intocadas.
6. **Medição**: Lighthouse e tamanho do bundle antes/depois.

## Detalhes técnicos

- Alvos: `vite.config.ts` (manualChunks), `src/components/routing/LazyRoutes.tsx`, `src/utils/sharedPoll.ts` (agendador único), `src/hooks/useRealTimePrices.ts`, `src/hooks/useLiveApyRates.ts`, `src/hooks/useUsdBrlRate.ts`, `src/hooks/rwa/*`, `src/contexts/UnifiedWalletContext.tsx`, `src/components/portfolio/*`, edge functions `jupiter-proxy`, `apy-rates`, `crypto-price-proxy`, `dex-price-oracle`.
- Intocados: `kaminoKtx.ts`, `kaminoWithdrawAll.ts`, `meteora*`, `jupiterService.ts`, `useSolanaSign.ts`, `kamino-ktx`, prompt do Alfred.
- Validação: typecheck limpo, comparação de tamanho do bundle, e conferência visual de Início, Investir, Posições e Carteira com valores idênticos aos atuais.