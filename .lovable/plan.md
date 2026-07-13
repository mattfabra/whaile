## Problema

Ao adicionar liquidez pelo modal (Alfred ou manual), o depósito estava sendo persistido com `pool: poolKey` + `auto_compound: true`. Isso causa:

1. **Card duplicado em Earn → Posições**: o mesmo par aparece uma vez em `liquidityItems` (via on-chain SDK Meteora) e outra vez em `farmingItems` (via DB `farming_deposits` — que só filtra prefixo `liq-` e por isso trata o registro como "Cofre / Auto-reinveste").
2. **Card fantasma após resgate**: o `withdraw` só apaga do Supabase linhas com `pool LIKE 'liq-<key>%'`, então a linha `pool = 'USDT/USDC'` sobrevive e continua aparecendo como card de Auto-reinveste mesmo depois do resgate bem-sucedido.

## Solução

Remover completamente a opção de auto-reinveste dos modais de **liquidez** (manual e Alfred). Cofre/Auto-reinveste continua existindo, mas apenas via seção Farming — nunca via Liquidez.

### 1. `src/components/earn/LiquidityZapInDialog.tsx`
- Remover o `useState` de `autoCompound` e todo o bloco de UI do toggle (linhas ~420-445).
- Fixar `persistAs = { poolName: 'liq-' + pool.key, autoCompound: false }` sempre. Isso alinha com o filtro de limpeza `.like('liq-<key>%')` do `withdraw`, garantindo que a linha suma no resgate.

### 2. `src/components/alfred/AlfredLiquidityDialog.tsx`
- Já usa `LiquidityZapInDialog` unificado, então a remoção do toggle resolve automaticamente o caso do Alfred. Confirmar que não há prop/estado de auto-compound sendo passado.

### 3. `src/hooks/useMeteoraLiquidity.ts` (cleanup defensivo)
- No `withdraw`, ampliar o delete do Supabase para também apagar linhas antigas sem prefixo `liq-`:
  ```
  .or(`pool.like.liq-${poolKey}%,pool.eq.${poolKey}`)
  ```
  Isso limpa registros stale de sessões anteriores (como o card residual que o usuário está vendo agora).

### 4. `src/components/earn/Posicoes.tsx` (defesa em profundidade)
- Em `farmingItems` (linha 199), reforçar o filtro para exigir `d.autoCompound === true` além de `!d.pool.startsWith('liq-')`. Assim, mesmo que apareça um registro futuro sem prefixo mas sem auto-compound, ele não vira card duplicado.

## Resultado

- Modal de adicionar liquidez (Alfred e manual) sem o switch de Auto-reinveste — fluxo mais simples.
- Uma posição de liquidez = um único card na aba Posições, sob "Minha Liquidez", sem badge de Auto-reinveste.
- Ao resgatar, o card desaparece imediatamente (o registro DB com prefixo `liq-` é apagado no fluxo atual; registros stale legados também são limpos).
- Cofres/Auto-reinveste continuam disponíveis apenas via Farming, sem sobreposição visual.
