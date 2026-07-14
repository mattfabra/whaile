## Problema

Quando o usuário pede via Alfred "adicionar liquidez no par X/Y pagando com R$10 de SOL", o modal abre com R$9,77 (ou R$5) em vez de R$10 exato.

## Causa

Hoje o Alfred faz a conta `amountToken = 10 ÷ preço_BRL_do_SOL` no próprio LLM e envia só `amountToken` (em SOL) para o modal. O `AlfredLiquidityDialog` repassa esse valor como `initialSourceAmount`, e o `LiquidityZapInDialog` reconverte SOL → BRL usando o **preço live** dele (Jupiter + AwesomeAPI). Como:

- o preço que o LLM "chuta" nunca bate com o preço live do modal, e
- o LLM às vezes arredonda / divide por 2 achando que precisa mandar só metade,

o BRL exibido no modal fica sempre um pouco (ou muito) abaixo dos R$10 pedidos.

O `LiquidityZapInDialog` já aceita a prop `initialBrlAmount` que **tem precedência sobre `initialSourceAmount`** — basta usá-la.

## Correção

Passar o valor em BRL direto do Alfred para o modal, sem reconverter:

1. **`src/components/alfred/AlfredLiquidityDialog.tsx`**
   - Adicionar `resolveBrlAmount(data)` lendo `details.amountBRL` / `details.totalBRL` / regex "R$ 10" no summary → retorna string numérica (ex.: `"10"`).
   - Repassar como `initialBrlAmount={brl}` para `LiquidityZapInDialog`.
   - Manter `initialSourceAmount` como fallback só quando não há BRL (ex.: usuário disse "0.5 SOL" em token).
   - Manter `initialSource` do jeito que está.

2. **`supabase/functions/alfred-chat/index.ts`**
   - Reforçar no prompt de LIQUIDEZ que, quando o usuário informar valor em reais, `amountBRL` é o campo canônico (string tipo `"10"` sem "R$"), e que `amountToken` é opcional/estimativa. O modal recalcula o token com preço live.
   - Remover a instrução de calcular `amountToken = N ÷ preço_BRL_de_Z` — o LLM não precisa mais fazer essa conta (fonte do erro). O prompt fica: "envie `amountBRL` numérico; o modal converte para token com preço live". Manter regra de reserva de 0.10 SOL só para o caso de pagamento em SOL (validação continua no modal via `LIQUIDITY_SOL_TOTAL_RESERVE`).

Não mexe em `LiquidityZapInDialog`, `useMeteoraZapIn`, `meteoraZapIn.ts` nem no fluxo de swaps — só ajusta o que entra no modal.

## Resultado

Pedindo "10 reais de SOL" o modal abrirá com **R$10,00** exatos, e a conversão para SOL usará o mesmo preço live que o resto do modal já usa nos avisos de saldo/reserva.