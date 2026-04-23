

## Correção: erro "Privy ainda inicializando" + bloqueio de saldo SOL para depósitos pequenos

### Problema 1 — "Carteira Whaile (Privy) ainda inicializando" no `addLiquidity`

**Causa real**: O zap-in faz até 3 transações em sequência (swap A → swap B → addLiquidity). Os swaps usam `useSolanaSign` (hook oficial do Privy via `useSignTransaction`), mas o `addLiquidity` usa o `signTransaction` antigo do `UnifiedWalletContext`, que internamente chama `signLegacyTransaction()` em `signTransaction.ts`.

Entre o segundo swap e o `addLiquidity` passam 5–25 segundos (polling de saldo via `pollBalanceIncrease`, `getActiveBin`, criação da posição). Nesse intervalo o array `walletsRef.current` do Privy pode ficar momentaneamente sem o `provider.signTransaction` válido (rehydration do SDK), e `resolveWallet()` retorna `null`. Como o usuário Privy não tem `window.solana`, cai direto em `throwPrivyNotReady()`.

A "espera de 8s" existente em `signTransactionFn` só dispara quando `walletsRef.current` está **vazio** — não cobre o caso em que existe wallet mas o `provider` está temporariamente indisponível.

**Solução**: Migrar o `addLiquidity` para usar **o mesmo signer oficial do Privy** já usado nos swaps (`useSolanaSign.signLegacyTx`), eliminando a dependência do path legado problemático.

- Adicionar em `useSolanaSign.ts` (se ainda não existir) um helper `signLegacyTx(tx, address)` que serializa uma `Transaction` e chama `signTransaction` do Privy via `@privy-io/react-auth/solana` — análogo ao `signVersionedTx` existente.
- Em `useMeteoraZapIn.ts`, passar `signLegacyTx` do hook em vez de `signTransaction` do contexto para `executeZapIn({ signLegacyTx: ... })`.
- Adicionar fallback de retry no executor: se `addLiquidityToPool` falhar especificamente com a mensagem "ainda inicializando", aguardar 1s e tentar novamente até 3x antes de devolver o erro ao usuário.

### Problema 2 — "Saldo de SOL insuficiente" com R$ 39,44 disponíveis para depósito de R$ 10

**Causa real**: `validateZapInBalance` (linha 200-208) exige `solBalance ≥ sourceAmount + 0.085 SOL`. Para R$ 10 ≈ 0.025 SOL, precisaria de 0.025 + 0.085 = **0.11 SOL** total. O usuário tem ~0.13 SOL (39,44 BRL), que **deveria passar** — mas o cálculo de `sourceAmount` usa `solUsd` ainda em 0 quando a checagem roda (o `getSolUsdPrice` é assíncrono e pode resolver depois do click), gerando um `sourceAmount` incorreto, OU o saldo real do snapshot já está abaixo do buffer por flutuação de preço.

Além disso, o buffer fixo de 0.085 SOL para depósitos pequenos é **proporcionalmente abusivo**: para R$ 10, exigir R$ 30+ adicionais de SOL livre na carteira é desproporcional. O custo real de rent + fees está mais perto de 0.06 SOL (rent da posição) + ~0.005 SOL (fees + priority).

**Solução**:

1. **Recalibrar o buffer**: dividir em dois constantes
   - `RENT_BUFFER_SOL = 0.058` (mais próximo do rent real cobrado pela posição Meteora)
   - `FEE_BUFFER_SOL = 0.012` (priority fees + tx fees + wrap rounding)
   - Total: **~0.07 SOL** (vs 0.085 atual). Reduz em ~R$ 5 a barreira para depósitos pequenos.
   
2. **Ajustar mensagem de erro** em `validateZapInBalance` para diferenciar:
   - Se `solBalance < buffer`: "Você precisa de pelo menos X SOL livre só para taxa/rent."
   - Se `solBalance >= buffer` mas `solBalance < sourceAmount + buffer`: "Você tem Y SOL. Para depositar R$ N precisa de Z SOL (depósito + reserva)." Hoje a mensagem mistura tudo.
   
3. **Garantir `solUsd` carregado antes de habilitar o botão Confirmar** no `LiquidityZapInDialog.tsx` — desabilitar e mostrar "Carregando preço do SOL..." se `solUsd === 0` e `source === 'SOL'`. Hoje, se `solUsd` resolveu como 0 (falha do Jupiter), o `sourceAmount` sai zerado e a validação confunde o usuário.

4. **Sincronizar o cálculo de `sourceBalance` exibido na UI** com o usado em `validateZapInBalance` — hoje a UI mostra saldo bruto e `exceedsBalance` usa saldo - buffer, o que pode mostrar "saldo R$ 39 ✓" mas erro "insuficiente" no submit. Adicionar tooltip/nota: "Disponível para depositar: R$ X (após reserva de rede)."

### Arquivos a alterar

- `src/hooks/useSolanaSign.ts` — adicionar/expor `signLegacyTx` se ainda não existir.
- `src/hooks/useMeteoraZapIn.ts` — usar `signLegacyTx` do hook Privy em vez do `signTransaction` do contexto; adicionar retry específico para erro "ainda inicializando".
- `src/services/solana/meteoraLiquidity.ts` — recalibrar `RENT_BUFFER_SOL` (0.058) e `FEE_BUFFER_SOL` (0.012); manter export `LIQUIDITY_SOL_BUFFER`.
- `src/services/solana/meteoraZapIn.ts` — refinar mensagens de `validateZapInBalance` (separar "buffer falta" vs "depósito + buffer falta").
- `src/components/earn/LiquidityZapInDialog.tsx` — bloquear Confirmar enquanto `solUsd === 0` e `source === 'SOL'`; mostrar "Disponível para depósito" abaixo do saldo bruto quando SOL.

### Sem alterações

- Lógica de execução do zap-in (swaps, polling, addLiquidity SDK calls).
- `signTransaction.ts` (continua sendo usado por outras partes do app).
- Dropdown/botões de "Pagar com" (já corrigidos).
- Withdraw, posições, banco, outras abas.

### Critério de sucesso

1. Depósito de R$ 10 em SOL/USDT pagando com SOL, com saldo de ~0.10 SOL na carteira: passa pré-validação e executa.
2. Após dois swaps Jupiter, o `addLiquidity` assina sem cair em "Privy inicializando" (ou se cair, o retry automático resolve nos próximos 1-2s).
3. Mensagem de saldo insuficiente fica clara sobre o que falta (buffer vs depósito).
4. Botão Confirmar fica desabilitado com aviso enquanto preço de SOL não carrega.
5. Withdraw e demais fluxos seguem funcionando inalterados.

