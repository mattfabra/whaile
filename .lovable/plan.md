

## Correção: Resgate parcial deixando dust + erro 0x1788 do Jupiter

### Diagnóstico

Dois bugs combinados no caminho de unstaking via Alfred:

**Bug 1 — Resgate parcial sempre deixa sobra:**
Quando o usuário pede "resgata 0.00785 de premium", o Alfred emite `amountSol: "0.00785"` e o executor chama `jitoStaking.withdraw(..., 0.00785, undefined, undefined)`. Como `tokenAmount` não vai preenchido, a função **converte** `0.00785 SOL ÷ rate(1.03) ≈ 0.00762 jitoSOL` e faz o swap. Resultado: o swap devolve só `0.00785 SOL`, mas a posição on-chain era `0.007848791 jitoSOL ≈ 0.00808 SOL` — sobra ~`0.00023 jitoSOL` (~`0.00024 SOL`) preso na carteira. A cada tentativa o erro repete proporcionalmente, deixando dust.

**Bug 2 — Erro 0x1788 (SlippageToleranceExceeded) em valores pequenos:**
Após dois resgates parciais, sobrou `0.000363 jitoSOL` (~363.000 lamports). Quando o usuário tenta resgatar isso:
- O código tem `MIN_LAMPORTS = 1_000_000` que **infla** o pedido para 1.000.000 lamports
- Mas o usuário só tem 363.000 lamports → Jupiter monta a tx para gastar mais do que ele tem → simulação falha com `0x1788`
- Mesmo se tivesse o saldo, valores tão pequenos têm slippage real >> 300 bps no Jupiter

### Correções

**A) `src/hooks/useAlfredOperationExecutor.ts` — `executeUnstaking` mais inteligente**

1. **Sempre buscar saldo on-chain antes** (não só em `fullWithdraw`):
   - Chamar `stakingService.getBalance(connection, address)` no início e guardar `{ tokenBalance, solEquivalent, rate }`.
2. **Detectar "resgate efetivamente total"** quando o `amountSol` pedido for ≥ 95% do `solEquivalent`, ou quando a diferença residual seria dust (< 0.005 SOL):
   - Nesse caso forçar `fullWithdraw=true` e passar `tokenAmount = tokenBalance` (saldo cru on-chain, sem perda de precisão).
3. **Bloquear pedidos de resgate de dust** (saldo total < 0.005 SOL) com mensagem amigável: "Posição muito pequena para resgatar via swap (mínimo ~0.005 SOL). O valor restante é dust e não compensa o custo de rede."
4. **Para resgate parcial verdadeiro**, calcular `tokenAmount = (amountSol / rate)` aqui no executor com a `rate` que acabamos de buscar, e passar como `tokenAmount` para evitar a recomputação dentro do `withdraw`.

**B) `src/services/solana/jitoStaking.ts` e `classicStaking.ts` — `withdraw` mais seguro**

Substituir o `MIN_LAMPORTS` cego por uma regra com clamp:
```text
Se tokenAmount foi passado:
  jitosolLamports = floor(tokenAmount * LAMPORTS_PER_SOL)
Se NÃO foi passado:
  jitosolLamports = floor((amountSOL / rate) * LAMPORTS_PER_SOL)

# Buscar saldo real on-chain como teto
tokenBalanceLamports = floor(realBalance * LAMPORTS_PER_SOL)
jitosolLamports = min(jitosolLamports, tokenBalanceLamports)  # nunca pedir mais do que tem

# Piso real (não infla acima do saldo)
MIN_LAMPORTS = 1_000_000  # ~0.001 token
if jitosolLamports < MIN_LAMPORTS:
  throw new Error("Valor muito pequeno para resgate via swap (mínimo ~0.001). Posição residual é dust.")
```

E aumentar `slippageBps: 500` no quote para tolerar melhor a oscilação em valores pequenos (de 300 para 500).

**C) `supabase/functions/alfred-chat/index.ts` — prompt mais preciso**

Adicionar regra ao bloco de unstaking:
- "Se o valor pedido pelo usuário for ≥ 95% da posição ativa, trate como `fullWithdraw=true` mesmo que ele tenha digitado um número específico — assim a posição zera limpa sem deixar dust."
- "Se a posição total for menor que 0.005 SOL, responda SEM JSON: 'Sua posição é muito pequena para resgatar via swap (mínimo ~0.005 SOL). Esse valor é considerado dust.'"

### Por que isso resolve

- **Resgate cheio sempre zera**: quando o usuário pede ~o total, o tokenAmount cru on-chain entra direto no `withdraw` (mesma técnica que `StakingPositionCard` usa), eliminando perda por arredondamento.
- **Resgate parcial fica preciso**: cálculo de `tokenAmount` feito uma vez só com a rate atual, sem dupla conversão.
- **Erro 0x1788 sumirá**: nunca mais pedimos para o Jupiter swappar mais do que o usuário tem; e dust agora é bloqueado com mensagem clara em vez de cair em simulação.
- **Slippage 500 bps** dá margem para os swaps de valores pequenos que sofrem mais com volatilidade de rota.

### Detalhes técnicos

- O erro `0x1788` (decimal 6024) é o `SlippageToleranceExceeded` do programa Jupiter Aggregator v6.
- Threshold de 95% e dust de 0.005 SOL vêm do tamanho típico das fees de rede (~0.001 SOL) + spread do swap (~1%).
- A regra de "trate como full withdraw quando ≥95%" é defensiva: o LLM continua livre para emitir `fullWithdraw:false` com valor numérico, mas o executor decide o caminho seguro.
- Não toca em `executeStaking` (depósito não tem esse problema, sempre converte SOL → bSOL/jitoSOL).

### Arquivos alterados

- `src/hooks/useAlfredOperationExecutor.ts` — `executeUnstaking` busca saldo antes, detecta near-full e dust, repassa `tokenAmount` explícito.
- `src/services/solana/jitoStaking.ts` — `withdraw` faz clamp pelo saldo real, joga erro claro em dust, slippage 500.
- `src/services/solana/classicStaking.ts` — mesmas mudanças do `jitoStaking`.
- `supabase/functions/alfred-chat/index.ts` — prompt orienta tratar ≥95% como `fullWithdraw=true` e bloquear posições dust.

