## Problema

No modal **Comprar Tokens → aba Swap/Quick Trade**, o dropdown "Selecionar moeda para vender" (e o de comprar) usa apenas a lista verificada da Jupiter. As xStocks (AAPLx, TSLAx, etc.) não estão nessa lista verificada, então **não aparecem** no dropdown — o usuário compra a ação pela aba "Ações" mas não consegue vender/trocar via Swap.

## Solução

### 1. Injetar xStocks no dropdown do Swap

Alterar `SwapCryptoSelector.tsx` para passar as xStocks **tradáveis** como `customTokens` ao `CryptoDropdown` (o suporte a `customTokens` já existe e é usado pela aba Ações).

- Filtrar as xStocks pelas que já foram detectadas como tradáveis (aproveitar o `xstockPriceCache` — se tem preço > 0, é tradável; caso contrário, ocultar).
- Manter a lista Jupiter completa + mesclar xStocks tradáveis, com prioridade das cripto principais (SOL/USDC/USDT/BTC/ETH) no topo, cripto do meio, e xStocks no final agrupadas.
- No lado "De:" (vender), poderíamos ainda destacar as que o usuário efetivamente detém — mas por simplicidade e consistência com "Para:", incluímos todas tradáveis nos dois lados.

### 2. Ajuste no `CryptoDropdown`

Hoje, quando `customTokens` é passado, ele **substitui** a lista Jupiter (usado pela aba Ações, que só quer ações). Precisamos de um novo modo — `mergeCustomTokens: true` — que **soma** custom tokens à lista Jupiter em vez de substituir. A aba Ações continua usando o modo atual (substitui); o Swap usa o novo modo (mescla).

### 3. Feedback visual

Pequeno rótulo "Ação tokenizada" ou ícone discreto nas linhas de xStocks dentro do dropdown do Swap, pra deixar claro que é uma ação e não uma cripto.

## Minha opinião sobre expandir a lista de criptomoedas

**Não recomendo adicionar mais nada manualmente agora.** Motivos:

- O `CryptoDropdown` já carrega a **lista verificada completa da Jupiter** (centenas de tokens Solana com liquidez real). O que está exibido são só os "top" priorizados + busca — se o usuário digitar o nome/símbolo de qualquer token verificado, ele aparece.
- A lista `PRIORITY_SYMBOLS` (SOL, USDT, USDC, BTC, ETH, BONK, JUP, RAY, PYTH, RNDR) cobre bem o que é relevante para o público brasileiro/investidor casual. Adicionar mais "prioridades" só polui.
- Tokens muito voláteis/nichados (memes menores, farm tokens) aumentam risco de o usuário comprar algo ruim por engano. Manter enxuto = mais alinhado ao posicionamento "concierge de investimentos".

**O que faz sentido adicionar como prioridade**, se você quiser expandir um pouco: **JitoSOL, bSOL, mSOL** (LSTs, já usados no Earn — coerente ter no swap), e talvez **WIF, POPCAT** (memes populares Solana). Mas isso é opcional — o usuário já encontra tudo pela busca.

## Arquivos alterados

- `src/components/trading/quick-trade/CryptoDropdown.tsx` — novo prop `mergeCustomTokens` para mesclar (em vez de substituir) custom tokens com a lista Jupiter.
- `src/components/trading/quick-trade/SwapCryptoSelector.tsx` — passa as xStocks tradáveis via `customTokens` + `mergeCustomTokens`.
- (Opcional) `src/services/solana/xstockPriceCache.ts` — expor helper `getTradableXStocks()` que retorna só as com preço > 0.

## Fora do escopo

- Não mexer na aba "Ações" (StocksPanel) — continua funcionando exatamente como está.
- Não mexer em lógica de execução de swap — Jupiter já roteia xStocks nativamente.
- Não adicionar novas cripto à lista de prioridades sem sua confirmação.
