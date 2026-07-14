## Problema

Quando o Alfred abre o modal de liquidez, o modal aparece com o título "Confirmar depósito em /" (par vazio), o botão "Confirmar depósito" fica desabilitado e o passo a passo dos swaps + adicionar liquidez nunca aparece. Isso está acontecendo em **todos os pares** (SOL/ETH, SOL/USDC, etc.), não só um.

Além disso, quando o usuário pede um par que **não existe** na Whaile (ex.: BTC/ETH), o Alfred atualmente aceita e abre um modal quebrado — deveria responder que o par não está disponível e listar os pares suportados.

## Causa raiz

Em `src/components/alfred/AlfredLiquidityDialog.tsx`, a função `resolvePoolKey`:

1. Faz `.replace(/eth/i, 'Ethereum')` e `.replace(/btc/i, 'Bitcoin')` em cima da string em uppercase, o que produz strings corrompidas (ex.: `SOL/EthereumEREUM`) e nunca inverte a ordem (`SOL/ETH` deveria virar `Ethereum/SOL`).
2. Não valida contra a lista canônica de pool keys — sempre retorna algo (cai no default `SOL/USDT`), mas a string retornada raramente casa com uma chave real de `LIQUIDITY_POOLS`.
3. Resultado: `getLiquidityPoolsSkeleton().find(...)` retorna `undefined` → `pool` fica `null` → o `useEffect` de preview aborta (`if (!pool) return`) → `preview` continua `null` → botão desabilitado por `!preview` → passo a passo nunca aparece. Isso vale para qualquer par.

## Correção

### 1. `src/components/alfred/AlfredLiquidityDialog.tsx` (frontend, isolado)

Reescrever `resolvePoolKey` para:
- Extrair dois símbolos separados por `/` ou `-` do `details.poolKey` / `details.pool` / `details.par` / `summary`.
- Canonicalizar cada símbolo: `SOL`/`WSOL`→`SOL`, `USDC`→`USDC`, `USDT`→`USDT`, `BTC`/`WBTC`/`BITCOIN`→`Bitcoin`, `ETH`/`WETH`/`ETHEREUM`→`Ethereum`. Outros símbolos retornam `null`.
- Importar `LIQUIDITY_POOL_KEYS` de `meteoraLiquidity.ts` e testar as duas ordens (`A/B` e `B/A`). Retornar a chave canônica exata que casar.
- Se nada casar, retornar `null` (sem default silencioso).

Quando `resolvePoolKey` retorna `null`, `AlfredLiquidityDialog` deve:
- Disparar um `toast.error` com a lista de pares suportados: `"O par [X/Y] não está disponível na Whaile. Pares disponíveis: SOL/USDT, SOL/USDC, USDT/USDC, Bitcoin/USDC, Bitcoin/SOL, Ethereum/USDC, Ethereum/SOL."`
- Chamar `onCancel()` imediatamente (dentro de um `useEffect`) para fechar o modal e limpar a confirmação pendente do Alfred, sem renderizar nada.

Nenhuma mudança em `LiquidityZapInDialog.tsx`, `useMeteoraZapIn.ts` ou `meteoraLiquidity.ts`. Depois que `pool` for resolvido corretamente, o preview monta normalmente, o botão habilita e o passo a passo (swap-a → swap-b → add-liquidity) volta a aparecer.

### 2. `supabase/functions/alfred-chat/index.ts` (prompt)

Reforçar duas regras na seção LIQUIDEZ:
- **Uso literal do pool key**: emitir `poolKey` exatamente como aparece na lista canônica (`Ethereum/SOL`, não `SOL/ETH`, não `SOL/Ethereum`). Adicionar exemplo explícito.
- **Par não suportado**: se o usuário pedir um par fora da lista (ex.: BTC/ETH, SOL/DOGE), **NÃO emitir JSON de liquidez**. Responder em texto: `"O par [X/Y] não está disponível na Whaile. Os pares que temos são: SOL/USDT, SOL/USDC, USDT/USDC, Bitcoin/USDC, Bitcoin/SOL, Ethereum/USDC, Ethereum/SOL. Qual desses você quer usar?"`.

## Fora do escopo

- `useMeteoraZapIn`, `LiquidityZapInDialog`, `meteoraZapIn.ts`, `meteoraLiquidity.ts` — o zap-in em si já funciona.
- UI global, outros modais, outras operações do Alfred.

## Como validar

1. Alfred → "adicionar liquidez no par SOL/ETH pagando com SOL, R$ 9,74"
   - Modal abre com título `Confirmar depósito em Ethereum/SOL`.
   - Card "Como o seu depósito será dividido" aparece após ~1s.
   - Botão "Confirmar depósito" fica habilitado.
   - Ao clicar, os 3 passos aparecem e a operação executa.
2. Repetir com SOL/USDC, USDT/USDC, Bitcoin/SOL — mesmo comportamento.
3. Alfred → "adicionar liquidez no par BTC/ETH"
   - Alfred responde em texto que o par não está disponível e lista os pares válidos, sem abrir modal.
