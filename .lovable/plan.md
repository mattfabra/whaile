## Problema

Ao comprar uma xStock (ex: AAPLx), no Personal Portfolio a linha aparece como:
- **Nome:** `XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp` (mint address cru)
- **Valor em USD/BRL:** vazio (só aparece a quantidade)

## Causa

Duas peças faltando para xStocks (as 10 ações de `src/config/xstocks.ts`):

1. **Resolução de símbolo/nome:** `useOnchainAssets` procura em `SOLANA_KNOWN_TOKENS` e depois no cache Jupiter (`resolveToken`). xStocks não estão em nenhum dos dois, então cai no fallback do `resolveToken` que devolve o mint como `symbol`/`name`.
2. **Preço:** `useCryptoPrices` (CoinGecko) não cobre xStocks e `MOCK_TOKEN_PRICES` também não tem essas ações. Sem preço → `currentValue = 0` → MoneyDisplay não renderiza USD/BRL.

BRL/logo funcionam automaticamente uma vez que `symbol` + `price` estejam corretos (`MoneyDisplay` já converte USD→BRL via `useUsdBrlRate`; `CryptoLogo` já cai em avatar com iniciais).

## Solução

### 1. Registrar xStocks como tokens conhecidos
Em `src/config/knownTokens.ts`, adicionar as 10 xStocks a `SOLANA_KNOWN_TOKENS` iterando sobre `XSTOCKS`:
- `symbol` = `AAPLx`, `TSLAx`, etc.
- `name` = `Apple`, `Tesla`, etc. (nomes que já estão em `xstocks.ts`)
- `decimals: 8`
- **NÃO** marcar como `isInvestmentToken` (ações devem aparecer no Personal Portfolio como tokens normais, conforme decisão prévia — "Option A")

Isso resolve o nome/símbolo no `useOnchainAssets`.

### 2. Cache de preço USD via Jupiter
Criar `src/services/solana/xstockPriceCache.ts` (padrão idêntico ao `rwaPriceCache.ts`):
- `getXStockUsdPrice(symbol)` → cota `1 xStock → USDC` na Jupiter, cacheia 60s
- Retorna 0 em caso de falha

### 3. Injetar preços no `useCryptoPrices`
Em `src/services/crypto/priceHooks.ts`:
- Adicionar um `useEffect` que, ao montar, dispara `getXStockUsdPrice()` para cada símbolo em `XSTOCKS`
- Guardar em state local `xstockPrices: CryptoPrice[]`
- No `combinedPrices` (useMemo), fazer merge dos preços xStock (upsert por símbolo)
- Refresh a cada ~60s junto com o intervalo já existente

Assim `AssetList` / `AssetListItem` encontram o preço via `prices.find(p => p.symbol === 'AAPLx')` sem precisar de outra alteração.

### 4. Ajuste opcional para `AssetList` (fallback)
`AssetList.getPrice()` já tem fallback para `MOCK_TOKEN_PRICES`. Como o preço agora virá via merge no `useCryptoPrices`, nenhuma alteração aqui é necessária — mas se o cache demorar a preencher, o item mostra "R$ 0,00" por alguns segundos. Aceitável (mesmo comportamento do PAXG).

## Arquivos alterados

- `src/config/knownTokens.ts` — merge de `XSTOCKS` em `SOLANA_KNOWN_TOKENS`
- `src/services/solana/xstockPriceCache.ts` — novo, cache Jupiter → USDC
- `src/services/crypto/priceHooks.ts` — injeta preços xStock em `combinedPrices`

## Detalhes técnicos

- xStocks têm 8 decimais (padrão Backed). Jupiter `getQuote('AAPLx', 'USDC', 1)` retorna o preço unitário em USDC diretamente.
- Se um símbolo do xStock coincidir com um ticker do CoinGecko (não coincide — `AAPLx` != `AAPL`), o merge substitui pela cotação Jupiter (fonte de verdade para tokens Solana).
- Conversão USD→BRL já ocorre em `MoneyDisplay` via `useUsdBrlRate`, então nada de novo no lado BRL.

## Fora de escopo

- Não mexer no fluxo de compra (funciona).
- Não mexer em Alfred (já sabe operar xStocks).
- Logos: `CryptoLogo` já lida com ausência de imagem gerando iniciais. Se quiser logos reais no futuro, adicionar `logoUrl` em `XSTOCKS` (podemos fazer depois).