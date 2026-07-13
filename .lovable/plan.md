
## Problema

Quando o resgate de liquidez é feito pelo **Alfred**, a transação on-chain roda com sucesso mas os grids "Minhas Posições de Liquidez", "Posições Ativas" (home) e a aba "Posições" do Earn continuam mostrando a posição ativa.

## Causa

Existem dois caminhos de resgate de liquidez no app:

1. **UI direta** (`useMeteoraLiquidity.withdraw`) — faz tudo certo: limpa `userDeposits`, `onChainPositions`, caches em memória/localStorage/sessionStorage, marca o pool como `recentlyWithdrawn` (evita re-hidratação por 60s) e deleta as linhas no Supabase com `.like('pool', 'liq-<poolKey>%')`.

2. **Alfred** (`executeLiquidezResgate` em `src/hooks/useAlfredOperationExecutor.ts`) — chama `removeLiquidityFromPool` direto e:
   - **não** atualiza o estado do hook `useMeteoraLiquidity` (a snapshot lê daí),
   - **não** limpa os caches (localStorage/sessionStorage/memória) — no reload a posição volta,
   - **não** marca `recentlyWithdrawn`, então a descoberta on-chain seguinte pode re-hidratar a posição,
   - deleta o Supabase em background com `.eq('pool', 'liq-<poolKey>')` exato (perde duplicatas legadas),
   - só dispara um `portfolio-updated` genérico, que ninguém no fluxo de liquidez escuta.

Resultado: `usePositionsSnapshot` continua vendo a posição em `liquidity.onChainPositions` / `liquidity.userDeposits` e todos os grids permanecem populados.

## Solução

Fazer o executor do Alfred reusar o `withdraw` canônico do hook `useMeteoraLiquidity`, para que **todo resgate — via UI ou via Alfred — passe pelo mesmo caminho de limpeza**.

### Mudanças

**`src/hooks/useAlfredOperationExecutor.ts`**
- Importar e consumir `useMeteoraLiquidity()` no hook do executor (ele já é um hook React).
- Em `executeLiquidezResgate`, substituir a chamada direta a `removeLiquidityFromPool` + delete Supabase em background por `await liquidity.withdraw(poolKey)`.
- Manter o dispatch de `portfolio-updated` (outros consumidores dependem dele) e o retorno com `poolKey` como `outputSymbol`.
- Adicionar `liquidity.withdraw` às dependências do `useCallback` e à lista de deps do executor agregado (linha 1050).

### Efeitos

- `Minhas Posições de Liquidez` (bloco no wallet/portfolio) esvazia imediatamente — o hook filtra por `hasValue` em `onChainPositions` e por `userDeposits`.
- Card "Posições Ativas" na home zera o valor de Liquidez (usa a mesma snapshot).
- Aba "Posições" em `/earn` some com o card do par resgatado.
- Reload da página não ressuscita a posição (cache foi purgado e Supabase deletado com pattern `.like`).
- Descoberta on-chain em segundo plano não re-hidrata (pool marcado como `recentlyWithdrawn` por 60s).

## Escopo desta tarefa

Somente **liquidez** nesta rodada, conforme pedido ("começando com liquidez"). Os outros resgates via Alfred (staking, farming, RWA, lending/emprestar) provavelmente têm bugs análogos e vou revisá-los em seguida, um a um, depois que você confirmar que liquidez ficou correta.

## Detalhes técnicos

- Não altero `useMeteoraLiquidity.withdraw` — ele já está correto.
- Não altero UI dos grids (`LiquidityPositionsBlock`, `HomeActivePositionsCard`, aba Posições) — todos leem de `usePositionsSnapshot`, que reflete o estado do hook automaticamente.
- Sem mudanças de schema, sem mudanças em edge functions.
