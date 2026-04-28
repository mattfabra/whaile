# Correções Alfred — staking, modal, liquidez 1-moeda e pré-validação

Cinco frentes pequenas, cada uma em arquivos isolados. Sem mudanças de schema.

---

## 1) Modal "Processando" não reseta entre operações diferentes ou iguais. 

**Causa real**: o `key` do modal hoje é `${operation}-${summary}`. Quando o Alfred propõe uma 2ª operação **idêntica** (mesmo summary) ou quando o modal é remontado com `confirmationData` recém-criado mas o `isExecuting` do hook ainda está `true` por uma fração de segundo (race entre `setIsExecuting(false)` no `finally` e a chegada da nova confirmação), o React reusa a instância e mostra "Processando".

**Correção** (`AlfredChat.tsx` + `AlfredConfirmationModal.tsx`):

- Trocar a `key` para incluir um timestamp único por proposta: gerar `confirmationData.id` (uuid curto) no momento em que `useAlfredChat` cria o objeto, e usar `key={confirmationData.id}`.
- No `AlfredConfirmationModal`, ignorar prop `isExecuting=true` durante os primeiros 200ms após mount (guard via `useEffect` que só "habilita" o estado processando depois que `hasCompleted` virou true localmente). Isso evita herdar processamento de operação anterior.
- Resetar `hasCompleted` e `timeoutReached` também quando `data.id` muda (não só `summary`).

---

## 2) Staking via Alfred travado — mesma raiz do swap

**Causa**: `executeStaking` (linha 242 de `useAlfredOperationExecutor.ts`) **não recebe** `cb?: ExecutionCallbacks` e **não propaga** a assinatura via `onSignatureSent`. Como `classicStaking.deposit` / `jitoStaking.deposit` enviam a tx e depois fazem polling de 30 × 2s = 60s para confirmar, o modal Alfred fica "Processando" o tempo todo, sem possibilidade de fechar otimisticamente nem mostrar Solscan.

**Correção** (`useAlfredOperationExecutor.ts` + `classicStaking.ts` + `jitoStaking.ts`):

- Estender a assinatura de `deposit(...)` em ambos os serviços para aceitar um callback opcional `onSignatureSent?: (sig: string) => void`. Chamá-lo logo após `connection.sendRawTransaction(...)`, antes do loop de polling.
- `executeStaking` recebe `cb?: ExecutionCallbacks` e repassa `onSignatureSent` ao serviço, igual ao `executeSwap`.
- `executeStaking` envolve o `deposit` num `try/catch` que retorna `{ success: false, txSignature: lastSig, error }` se o polling timeout dispara mas a assinatura já foi obtida — assim o `AlfredChat.handleConfirm` cai no caminho "isTimeoutError && sigToShow" e mostra "Enviada — confirmação pendente" com link Solscan, em vez de toast preso.
- Atualizar `execute()` no switch para passar o `cb` também para staking: `case 'staking': return await executeStaking(data, cb);`.
- Mesma alteração para `unstaking` (já usa `versionedSign` com polling — adicionar callback de assinatura no `withdraw` que já existe).

---

## 3) Alfred não permite adicionar liquidez com uma moeda só

**Causa**: `executeLiquidez` (linha 432) usa apenas o caminho legado `addLiquidityToPool(amountA, amountB)` que exige saldos prontos de ambos os tokens. Não invoca o `meteoraZapIn` que já existe em `src/services/solana/meteoraZapIn.ts` e faz exatamente isso (split BRL → swap → addLiquidity).

**Correção** (`useAlfredOperationExecutor.ts` + `supabase/functions/alfred-chat/index.ts`):  
  
-usar o Modal que temos em liquidez.

- Refatorar `executeLiquidez`:
  1. Detectar moeda de origem (`d.sourceToken` como `'SOL' | 'USDC' | 'USDT'`, default `SOL`).
  2. Detectar valor em BRL (`d.amountBRL`) ou em token (`d.amountToken`).
  3. Chamar `previewZapIn(...)` de `meteoraZapIn.ts` para obter `swapAQuote`, `swapBQuote`, `amountAEstimated`, `amountBEstimated` e `warnings`.
  4. Chamar `executeZapIn(...)` (ou função equivalente do mesmo módulo — verificar nome exato durante implementação) que faz os swaps + `addLiquidityToPool` numa sequência única.
  5. Manter compatibilidade: se o usuário fornecer `amountA` E `amountB` explícitos, usar o caminho atual.
- No system prompt da edge function `alfred-chat`, adicionar:
  - Quando o usuário disser "adicionar liquidez com R$X em SOL/USDC pagando com SOL" (ou similar), retornar `operation: "liquidez"` com `details.poolKey`, `details.sourceToken: "SOL"`, `details.amountBRL: X`. Não exigir `amountA`/`amountB` separados.

---

## 4) Aviso "SOL insuficiente" disparando incorretamente

**Causa provável**: a verificação no fluxo de liquidez usa `solBalance < amountSol + LIQUIDITY_SOL_BUFFER` mas, em zap-in com SOL como source, o `amountSol` da posição já inclui o que vai ser swapado para USDC. Hoje a checagem está somando o buffer **em cima** do valor total (parte SOL + parte que vira USDC), em vez de checar apenas que `solBalance ≥ sourceAmount + buffer`.

Ex.: usuário tem 0.08 SOL, quer aplicar tudo em SOL/USDC. `sourceAmount = 0.08`, mas o cálculo interno faz `precisaSol = sourceAmount * 0.5 + (sourceAmount * 0.5 outro = parte que vai virar USDC) + buffer 0.01` e dispara o aviso quando na verdade o swap consome o saldo, não exige saldo extra.

**Correção** (`meteoraZapIn.ts` + `executeLiquidez` no executor):

- Para o caso `sourceToken = SOL`: validar `solBalance >= sourceAmount + LIQUIDITY_SOL_BUFFER` (0.07 hoje). Não somar amountA + amountB do destino.
- Para `sourceToken = USDC/USDT`: validar `solBalance >= LIQUIDITY_SOL_BUFFER` (apenas para taxa de rede) e `usdBalance >= sourceAmount`.
- Logar saldo, sourceAmount, buffer e resultado da checagem para facilitar debug futuro.

---

## 5) Pré-validação completa ANTES de tentar a operação

**Padrão atual**: validações pingadas no meio do fluxo — usuário só descobre falta de saldo / token / aprovação **depois** de assinar ou tentar.

**Correção** — criar um helper `validateLiquidityPreconditions` em `meteoraZapIn.ts`:

```
returns { ok: boolean, errors: string[], warnings: string[] }
```

checagens:

- Carteira conectada e endereço válido.
- Pool existe e está ativa (`getLiquidityPoolByKey` retorna não-nulo).
- Saldo do `sourceToken` ≥ `sourceAmount` (e ≥ `sourceAmount + buffer` quando source = SOL).
- Saldo de SOL ≥ `LIQUIDITY_SOL_BUFFER` (sempre, para taxa de rede).
- `previewZapIn` retorna `swapAQuote` e `swapBQuote` válidos (sem erro de cotação).
- `priceImpact` aceitável (< 5%) — caso contrário, warning, não erro.

`executeLiquidez` chama esse validador **antes** de qualquer assinatura e, se `errors.length > 0`, retorna imediatamente:

```
{ success: false, error: errors.join(' • ') }
```

A mesma estratégia aplicada ao staking (`executeStaking`): validar saldo SOL ≥ `amount + buffer` antes de chamar `deposit`.

---

## Arquivos tocados

- `src/components/alfred/AlfredChat.tsx` — `key` baseada em `id` único
- `src/components/alfred/AlfredConfirmationModal.tsx` — reset por `id`, guard de 200ms
- `src/hooks/useAlfredChat.ts` — gerar `id` em cada `ConfirmationData`
- `src/hooks/useAlfredOperationExecutor.ts` — propagar `onSignatureSent` em staking, refatorar `executeLiquidez` (zap-in), pré-validação
- `src/services/solana/classicStaking.ts` + `jitoStaking.ts` — aceitar callback de assinatura no `deposit`
- `src/services/solana/meteoraZapIn.ts` — adicionar `validateLiquidityPreconditions` e corrigir cálculo de saldo SOL
- `supabase/functions/alfred-chat/index.ts` — instruções para liquidez com 1 moeda no system prompt

Sem mudanças de schema, sem mudanças globais de UI.