

## Diagnóstico

### Problema 1 — Cotação zerada para wBTC/wETH
Em `jupiterService.ts` linha 183-188, o fallback de `findTokenBySymbol` usa decimals hardcoded errados:
```ts
decimals: upperSymbol === 'SOL' ? 9 : 6
```
WBTC e WETH têm 8 decimais, mas recebem 6. O `amount` enviado à Jupiter Quote API fica errado (100x menor), gerando cotação zero ou erro.

**Correção**: Usar um mapa de decimais conhecidos no fallback de `findTokenBySymbol`, cobrindo SOL(9), USDC/USDT/JUP/RAY/PYTH(6), WBTC/WETH/RNDR(8), BONK(5).

### Problema 2 — Ícones não carregam
Os tokens BONK, JUP, RAY, PYTH, RNDR no fallback (linhas 162-166) não têm `logoURI`. Quando a API do Jupiter carrega com sucesso, os logoURIs vêm da API e funcionam. Mas se cai no fallback, ficam sem ícone.

Além disso, `CryptoLogo` com `image` undefined já mostra o fallback genérico corretamente (error=true de início). Mas se a API carrega e retorna URLs de logo que ficam pendentes sem resolver, o componente mostra skeleton infinitamente.

**Correção**: 
1. Adicionar logoURIs aos tokens de fallback que estão sem.
2. Adicionar timeout de 5s no `CryptoLogo` — se a imagem não carregar em 5s, mostrar ícone genérico.

### Problema 3 — Taxa em SOL e nomes de exibição
- A taxa no `PriceInfo` mostra em unidades do token de entrada, mas deveria mostrar em SOL como "Taxa da transação".
- wBTC/wETH devem aparecer como "BTC"/"ETH" nos símbolos exibidos na interface (não só no nome).

**Correção**:
1. No `PriceInfo`, a fee do Jupiter já vem em unidades do input token. Para exibir em SOL, precisamos do fee em SOL da routePlan (feeMint). Alternativamente, converter usando o preço.
2. Adicionar display overrides de símbolo: WBTC→BTC, WETH→ETH em `useJupiterTokenList` e `CryptoDropdown`.

---

## Plano de implementação

### 1. `src/services/solana/jupiterService.ts`
- Corrigir `findTokenBySymbol` fallback para usar mapa de decimais corretos por token.
- Adicionar logoURIs para BONK, JUP, RAY, PYTH, RNDR no fallback.

### 2. `src/hooks/useJupiterTokenList.ts`
- Adicionar `SYMBOL_DISPLAY` overrides: WBTC→BTC, WETH→ETH.
- Aplicar override de símbolo no `sanitizeName` e no mapeamento de tokens.

### 3. `src/components/common/CryptoLogo.tsx`
- Adicionar timeout de 5s: se a imagem não carregar, forçar fallback genérico (ícone Coins).

### 4. `src/components/trading/quick-trade/PriceInfo.tsx`
- Mudar exibição da taxa para SOL (buscar fee da routePlan onde feeMint === SOL mint, ou converter).

### 5. `src/components/trading/quick-trade/CryptoDropdown.tsx`
- Exibir símbolo sanitizado (BTC em vez de WBTC) no dropdown.

Nenhuma alteração visual de layout. Apenas correção de dados e lógica.

