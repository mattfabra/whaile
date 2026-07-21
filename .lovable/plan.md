
## Diagnóstico

O número "grandão" no Portfolio Value (e no saldo do My Wallet) aparece maior no início e depois "cai" para o real por causa de **preços mock usados como fallback enquanto os preços reais ainda não carregaram**.

Fluxo atual ao abrir o app:

1. Os saldos on-chain (SOL, USDC, BTC tokenizado, etc.) já vêm rápido do RPC.
2. Os **preços reais** (Jupiter/CoinGecko) demoram alguns segundos.
3. Enquanto os preços reais não chegam, o código usa `MOCK_TOKEN_PRICES` como fallback em dois pontos:
   - `src/hooks/useOnchainAssets.ts` (calcula `value = amount × price` de cada token)
   - `src/components/portfolio/hooks/usePortfolioCalculations.ts` (soma o portfolio total)
4. Os mocks são valores fixos costumeiramente **acima** do preço real (ex.: `SOL=180`, `BTC=95000`, `ETH=3500`, `MSOL=190`). Então o total inicial fica inflado.
5. Quando os preços reais chegam, tudo é recalculado e o valor "desce" para o correto.

O mesmo acontece com a taxa USD→BRL: começa em `null` (BRL=0) e depois pula, mas o efeito visível de "número maior que desce" é dominado pelos mocks.

## Proposta

Em vez de mostrar um número estimado com preços mock e depois corrigir, **esperar os dados reais** antes de mostrar valores. Se um preço específico ainda não existe, tratamos aquele token como "carregando" — não substituímos por mock no display.

Escopo restrito a UI/apresentação. Sem mexer em operação, swaps, lending etc.

### Mudanças

1. **`src/hooks/useOnchainAssets.ts`**
   - Remover fallback para `MOCK_TOKEN_PRICES` no cálculo de `asset.value`. Se o preço real não existe ainda, `value = 0` e o hook expõe uma flag `pricesReady` (true quando pelo menos SOL + os tokens que o usuário tem têm preço real).

2. **`src/components/portfolio/hooks/usePortfolioCalculations.ts`**
   - Idem: remover fallback mock no cálculo de totais. Expor `isReady` (true quando `prices.length > 0` e todos os assets do usuário têm preço real correspondente).
   - Enquanto `isReady === false`, não atualizar `portfolioValue` — manter `null`/`undefined` em vez de escrever um número parcial.

3. **`src/components/home/HomeGreeting.tsx`**
   - Enquanto `isReady === false` **ou** `brlRate == null`, renderizar um skeleton (ex.: linhas cinza pulsando com tamanho parecido ao número final) no lugar do valor grande e da variação diária. Assim que ambos ficam prontos, mostra o valor real de uma vez.

4. **`src/components/wallet/MyWalletPanel.tsx`** (e o card de saldo do "My Wallet")
   - Mesma lógica: por token, se ainda não tem preço real, mostrar skeleton nos campos de valor em USD/BRL (o `amount` do token pode aparecer normalmente, pois já é real do RPC).
   - No total do My Wallet, esperar preços + BRL prontos antes de exibir o número.

5. **Manter `MOCK_TOKEN_PRICES` apenas para uso interno** (cálculos que não são exibidos como "meu portfolio"), como quotes/simulações que precisam de um número aproximado. Nada de mock em componente visual de "quanto eu tenho".

### Resultado esperado

- Ao abrir a Whaile, o usuário vê brevemente um skeleton no lugar do Portfolio Value e depois o **número real definitivo** — sem aquele "pulo pra baixo".
- Vale para o total do portfolio, a variação diária, o total do My Wallet e o valor em USD/BRL de cada token na lista.

### Fora do escopo

- Não altero lógica de operações (swap, staking, lending, RWA, xStocks).
- Não altero a origem dos preços (Jupiter/CoinGecko continuam iguais).
- Não removo `MOCK_TOKEN_PRICES` do arquivo — só paro de usar como preço visível.
