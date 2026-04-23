

## Diagnóstico final dos 3 problemas

### Problema 1 — "Saldo SOL insuficiente reserva 0.07 SOL" com 0.1 SOL digitado

**Causa**: A validação está **correta matematicamente** (0.1 SOL depósito + 0.07 SOL buffer = 0.17 SOL necessários). Mas a UX confunde porque:
- O usuário tem ex. 0.13 SOL total e digita 0.1 SOL pensando "sobra 0.03 para taxa".
- Não percebe que o **DLMM position account** sozinho custa ~0.057 SOL de rent (não recuperável até fechar a posição).
- O botão "Máx" hoje calcula `solBalance − 0.07`, mas a mensagem de erro não explica isso de forma clara.

**Correções**:
1. Reescrever a mensagem de erro para ser didática:
   *"Você tem 0.13 SOL. Para depositar 0.1 SOL, precisa de 0.17 SOL no total (0.1 do depósito + 0.07 reservados para taxa de rede e aluguel da posição). Reduza o valor para no máximo 0.06 SOL ou adicione mais SOL na carteira."*
2. Mostrar **abaixo do campo de input** uma linha "Máximo depositável: X SOL" calculada em tempo real (`solBalance − 0.07`), para o usuário ver o teto antes de digitar.
3. Auto-corrigir o campo: se digitar > max, exibir aviso inline em vermelho com o valor sugerido.

### Problema 2 — `TransferChecked: insufficient funds` (USDT) na pre-flight

**Causa**: O usuário está digitando uma quantidade de USDT **maior do que tem on-chain**. A validação atual (`getSplTokenBalance` → `balB < amountB * 1.005`) deveria pegar isso, MAS:
- A validação roda **só quando o usuário clica "Confirmar"**, não enquanto digita.
- O modal **não mostra o saldo de USDT** ao usuário durante o input — ele chuta o valor.
- A função `getSplTokenBalance` foi atualizada para cobrir Token-2022, mas **se o RPC retorna parcialmente (uma falha, outra sucesso)**, retorna `total = 0` com `anySuccess = true` — ou seja, não detecta saldo zero "real" vs. RPC quebrado em um dos programas.

**Correções**:
1. No `SolanaLiquidityPools.tsx`, buscar o **saldo real on-chain de cada token** (SOL via `solBalance`, SPL via `tokens` do `useUnifiedWallet`) e exibir abaixo de cada input: "Disponível: X USDT".
2. Adicionar botão "Máx" individual para cada token (usa o saldo SPL para tokens não-SOL, e `solBalance − 0.07` para SOL).
3. Bloquear o botão "Confirmar" se qualquer input > saldo disponível, com mensagem inline.
4. Em `getSplTokenBalance`: se `anySuccess` mas `total === 0`, fazer **uma segunda tentativa** com `getTokenAccountBalance` direto na ATA derivada — para confirmar que o zero é real.

### Problema 3 — Porcentagem de retorno (APY) incorreta na API

**Causa raiz**: Em `fetchDexScreenerData` (linha 176-177):
```ts
const dailyFees = volume24h * 0.003;  // ❌ 0.3% é fee de Raydium/Orca, NÃO Meteora
const apy = liquidity > 0 ? (dailyFees / liquidity) * 365 * 100 : 0;
```
Meteora DLMM tem fee variável por bin (`baseFactor / 10000`, tipicamente 0.01%–1% dependendo do par). Usar 0.3% fixo:
- **Superestima** APY de pares estáveis (USDT/USDC tem fee real ~0.01%) em ~30x.
- **Subestima** APY de pares voláteis (SOL/USDT tem fee ~0.2%–0.5%) em alguns casos.

**Correção**: Usar o `feeRate` real do `lbPair.parameters.baseFactor` (já buscado em `getLiquidityPoolsInfo` linha 206):
```ts
// dentro do loop em getLiquidityPoolsInfo, APÓS obter feeRate do SDK:
if (dexData && feeRate !== null) {
  const dailyFees = dexData.volume24h * feeRate;
  estimatedApy = dexData.tvl > 0 ? (dailyFees / dexData.tvl) * 365 * 100 : 0;
  estimatedApy = Math.round(estimatedApy * 10) / 10;
}
```
Se o SDK falhar e só tiver dados do DexScreener, manter fallback de 0.3% **mas marcar APY como "estimado"** com asterisco e tooltip explicando.

---

### Arquivos alterados

1. **`src/services/solana/meteoraLiquidity.ts`**:
   - `getLiquidityPoolsInfo`: recalcular APY usando `feeRate` real do SDK Meteora em vez do 0.3% hardcoded.
   - `getSplTokenBalance`: validação dupla via `getTokenAccountBalance` quando total = 0 e anySuccess = true.
   - Mensagens de erro SOL mais didáticas (mostrar saldo, valor digitado, valor sugerido).

2. **`src/components/earn/SolanaLiquidityPools.tsx`**:
   - Mostrar saldo disponível abaixo de cada input ("Disponível: X USDT").
   - Adicionar botão "Máx" para cada input individualmente (SPL = saldo total, SOL = saldo − 0.07).
   - Validar inputs em tempo real e desabilitar "Confirmar" se exceder saldo.
   - Texto explicativo sobre o buffer de 0.07 SOL próximo ao input do SOL.

### Resultado esperado

| Cenário | Antes | Depois |
|---|---|---|
| Usuário digita 0.1 SOL com 0.13 SOL | "saldo insuficiente reserva 0.07" (confuso) | "Máximo: 0.06 SOL (você tem 0.13, reservar 0.07 para taxas)" |
| Usuário digita 100 USDT sem ter | Falha cripto na pre-flight | Botão "Máx" mostra saldo real; botão Confirmar desabilitado |
| APY USDT/USDC mostrado | ~10–30% (errado, fee 0.3% fixo) | ~0.5–2% (correto, baseFactor real) |
| APY SOL/USDT mostrado | ~10–15% (subestimado) | ~20–40% (real, baseado em fee variável Meteora) |

Sem mudança em backend, banco, outras telas (Staking, Farming, Lending, RWA), Alfred ou onboarding.

