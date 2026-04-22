

## Bug fix: resgate de staking bloqueado incorretamente acima do mínimo

### Diagnóstico

A mensagem "Sua posição é muito pequena... mínimo ~0.005 SOL" tem **duas origens** na base de código:

1. **Prompt do Alfred** (`supabase/functions/alfred-chat/index.ts`, linha 341) — instrui o LLM a recusar emitir JSON antes mesmo de chegar ao executor.
2. **Executor** (`src/hooks/useAlfredOperationExecutor.ts`, linha 310) — bloqueio defensivo no frontend.

Existe ainda um terceiro nível, o limite real do swap on-chain:
3. **Serviços on-chain** (`classicStaking.ts:168` e `jitoStaking.ts:192`) — `MIN_LAMPORTS = 1_000_000` = **0.001 SOL**.

Com 0.008531 SOL o usuário está **acima de todos os três limites**, então as condições de código (`< 0.005`, `< 0.001`) estão corretas em si. O bloqueio veio do **LLM seguindo a regra textual do prompt e julgando mal** o valor (`0.008531` visualmente próximo do limite + threshold subjetivo levou o modelo a recusar). Além disso, há **incoerência de thresholds** entre as camadas (0.005 vs 0.001), o que é fonte clara de bugs.

### Correção

**1. `supabase/functions/alfred-chat/index.ts`**
- Linha 341: remover a regra que pede ao LLM para julgar o tamanho da posição. O LLM **não deve fazer cálculo de threshold**; quem decide é o executor.
- Substituir por uma instrução simples: "Sempre emita o JSON de unstaking quando o usuário tiver qualquer posição ativa do tipo solicitado. Se a posição for pequena demais para o swap, o executor retornará erro e mostrará a mensagem ao usuário — não tente prevenir isso no chat."
- Linha 349: remover o exemplo "Posição premium = 0.002 SOL... responder com mensagem de dust" (induzia o LLM a julgar valores).

**2. `src/hooks/useAlfredOperationExecutor.ts`**
- Linha 310: alinhar o threshold com o real limite on-chain. Trocar `balance.solEquivalent < 0.005` por `balance.solEquivalent < 0.001` (mesmo valor de `MIN_LAMPORTS` em `classicStaking.ts`/`jitoStaking.ts`).
- Atualizar a mensagem de erro para "(mínimo ~0.001 SOL)" para refletir o limite real.
- Linha 334: o bloco "residual would be dust" também usa `0.005` como threshold de residual — alinhar para `0.001` (mesma lógica: residual abaixo do `MIN_LAMPORTS` do swap deve ser absorvido em full-withdraw).

### Resultado

- Usuário com 0.008531 SOL conseguirá resgatar normalmente (passa em todos os 3 limites).
- Limite real fica unificado em **0.001 SOL** (alinhado ao `MIN_LAMPORTS` dos serviços `classicStaking`/`jitoStaking`).
- LLM não filtra mais por valor — decisão fica concentrada no executor + serviço on-chain, fonte única de verdade.

### Arquivos alterados

1. `supabase/functions/alfred-chat/index.ts` — remover regra de threshold no prompt (linhas 341 e 349).
2. `src/hooks/useAlfredOperationExecutor.ts` — baixar threshold de 0.005 → 0.001 SOL (linhas 310 e 334) e atualizar mensagem.

Sem alteração em outras telas ou componentes.

