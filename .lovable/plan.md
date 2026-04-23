

## Correção definitiva do sizing da perna SOL no Zap-in

### Diagnóstico

A mensagem `Pre-flight blocked: Após as conversões, não sobrou SOL suficiente...` confirma duas coisas:

1. **O diagnóstico está finalmente correto** — o parser identificou que a falha é mesmo na perna SOL/WSOL (via `SyncNative` antes do `TransferChecked`), não mais culpando USDT injustamente. Essa parte do plano anterior funcionou.
2. **O sizing da perna SOL ainda é otimista demais** — quando o pre-flight simula a transação real, o saldo de SOL não cobre: depósito + WSOL wrap + rent do position account + rent dos 2 ATAs + priority fee do Helius + fee de rede.

A fórmula atual `(currentSol - 0.085) * 0.97` deixa um buffer dinâmico que **falha quando o saldo é apertado**, porque ela presume que 0.085 SOL chega para todos os custos paralelos da Meteora — e na prática a posição DLMM consome próximo de 0.06 SOL só de rent + ~0.01 SOL de priority fee.

### Solução: orçamento absoluto, não percentual

Trocar a heurística de margens percentuais por um **orçamento fixo de custos conhecidos da Meteora**, calibrado pelos próprios logs do erro:

| Item | Custo estimado |
|---|---|
| Position account rent | ~0.057 SOL |
| 2 ATAs rent (token A + token B) | ~0.004 SOL |
| WSOL ATA wrap rent | ~0.002 SOL |
| Network fee (5 sigs aprox) | ~0.001 SOL |
| Priority fee (Helius dinâmico) | até ~0.015 SOL |
| **Total reserva Meteora** | **~0.08 SOL** |

Essa reserva fica acima do `LIQUIDITY_SOL_BUFFER` atual (0.07) e separada do "saldo de segurança do usuário".

### Mudanças de código

**`src/services/solana/meteoraLiquidity.ts`**
- Aumentar `RENT_BUFFER_SOL` de `0.06` para `0.075` (cobre rent da position + ATAs + WSOL wrap + priority fee real).
- `LIQUIDITY_SOL_BUFFER` passa de ~0.07 para ~0.085 SOL automaticamente.
- Atualizar mensagem do pre-flight bloqueado para informar o novo valor reservado.

**`src/services/solana/meteoraZapIn.ts`**
- Substituir `SOL_EXTRA_RESERVE = 0.015` por `SOL_EXTRA_RESERVE = 0.025` (folga adicional para flutuação de priority fee e arredondamentos de wrap).
- Mudar `SOL_SAFETY = 0.97` para `SOL_SAFETY = 0.95` (margem maior em pares com SOL).
- Ajustar `computeSolLeg` para nunca passar mais que `currentSol - LIQUIDITY_SOL_BUFFER - SOL_EXTRA_RESERVE - 0.005` (folga final fixa de 5 milisol).
- Acrescentar um piso mínimo: se `finalSOL < 0.01 SOL`, retornar erro amigável imediato — abaixo disso a Meteora rejeita por dust.
- Quando `source === 'SOL'` e o pool tem SOL, o cálculo deve descontar **antes** das duas reservas, em vez de aplicar margem percentual sobre o valor cheio.

**Logs**
- Adicionar no log `Pre-deposit diagnostics` o cálculo passo-a-passo: `currentSol`, `LIQUIDITY_SOL_BUFFER`, `SOL_EXTRA_RESERVE`, `solUsable`, `finalSOL` — para que, se ainda falhar, fique claro qual reserva está estourando.

### Sem alterações
- Diagnóstico de erro (`parseProgramErrorLogs`) já está correto.
- RPC central já está unificado.
- Withdraw, posições antigas, banco, Alfred, outras abas.

### Recomendação ao usuário
Após o fix, testar **com pares sem SOL primeiro** (USDT/USDC pagando com USDT) para validar o resto do fluxo, depois testar SOL/USDT pagando com USDC (perna SOL vem do swap, mais previsível), e por último SOL/USDT pagando com SOL.

Se ainda assim falhar com saldo de SOL apertado (< 0.2 SOL), a recomendação será exibir um aviso na UI antes da execução: *"Para depósitos em pares com SOL, recomendamos manter pelo menos 0.15 SOL livre na carteira além do valor a depositar."*

