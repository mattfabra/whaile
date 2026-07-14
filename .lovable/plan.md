## Problema

Você tem 0.1104 SOL e pediu para adicionar liquidez em SOL/ETH usando **todo o saldo**. O Zap-in fez 50/50:
- 0.055 SOL foi convertido em ETH (deu certo)
- 0.055 SOL deveria ser a "perna SOL" do depósito

Mas o depósito precisa reservar ~0.100 SOL na carteira (0.07 rent Meteora + 0.025 taxas + 0.005 folga). Como só sobraram ~0.055 SOL, o sistema abortou. O ETH convertido ficou na carteira e a liquidez não foi adicionada.

Em resumo: quando o pagamento é em **SOL num par que contém SOL**, o buffer precisa ser reservado **duas vezes** (o lado SOL do par também é SOL), e o Alfred não fez essa conta — ele dividiu 100% do saldo em duas metades iguais.

## O que corrigir

### 1. `useAlfredChat` / prompt do Alfred (`supabase/functions/alfred-chat/index.ts`)

Regra nova quando o usuário paga em **SOL** e o par contém SOL:
- Máximo depositável ≈ `(saldoSOL - 0.10) * 2`
- Se o usuário disser "todo meu SOL" / "máximo", usar esse valor, **não** o saldo total
- Explicar em uma linha: "Reservei 0.10 SOL na carteira para taxas de rede e aluguel da posição"

Regra quando paga em SOL e o par **não** contém SOL (ex.: USDC/USDT): manter como está (só 1× o buffer).

### 2. Validação prévia em `useMeteoraZapIn` / `AlfredLiquidityDialog`

Antes de abrir o modal / antes de disparar `executeZapIn`:
- Se `source === 'SOL'` e o par contém SOL: verificar que `sourceAmount ≤ (saldoSOL - RESERVA_TOTAL) * 2`
- Se `source === 'SOL'` e o par **não** contém SOL: verificar `sourceAmount ≤ saldoSOL - RESERVA_TOTAL`
- Caso contrário, mostrar erro **antes** de executar swap, com o valor máximo sugerido

Isso evita gastar taxa no swap A/B para só depois o depósito falhar.

### 3. Mensagem de erro em `meteoraZapIn.ts`

Trocar o toast atual (que não sugere um valor) por algo acionável:
> "Não sobrou SOL suficiente para o depósito. Máximo recomendado para este par: **X SOL**. O ETH já convertido está na sua carteira — você pode usá-lo pagando com ETH da próxima vez, ou tentar de novo com um valor menor."

E calcular X com base na reserva real.

### 4. (Opcional, recomendado) Sugerir pagamento em USDC/USDT

Quando o saldo de SOL está próximo do limite (< 0.15 SOL) e o par contém SOL, o Alfred sugere pagar em **USDC** ou **USDT** se o usuário tiver saldo — assim o buffer é só 1× (~0.07 SOL) e o depósito cabe.

## Arquivos afetados

- `supabase/functions/alfred-chat/index.ts` — nova regra de cálculo de máximo depositável para SOL
- `src/hooks/useMeteoraZapIn.ts` — validação prévia com o dobro do buffer quando aplicável
- `src/services/solana/meteoraZapIn.ts` — `validateZapInBalance` recebe flag `poolContainsSol`, e a mensagem de erro final sugere o valor máximo real
- `src/components/alfred/AlfredLiquidityDialog.tsx` — bloquear "Confirmar" e mostrar sugestão de máximo antes de executar

## Nada disso muda

- Fluxo do Zap-in em si (swap → swap → add liquidity) continua idêntico
- Pares suportados, LIQUIDITY_SOL_BUFFER e demais constantes on-chain
- Comportamento quando o pagamento é USDC/USDT (já correto)
