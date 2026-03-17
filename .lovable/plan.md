

## Plano: Correções do Farming — Meteora DLMM Real + Auto-Compound

### Análise Crítica Antes da Implementação

Há **duas questões importantes** que precisam ser tratadas:

**1. Endereço SOL/USDT inválido:** O endereço fornecido `HWg7yB3C1BnmTKFGE1mNbEpbh2KhJnaZLraKYqw4dC` está truncado (39 chars, deveria ter 43-44). O código atual usa `HWg7yB3C1BnmTKFMtiLMnsMEhbzSJbBsyEF3rDHpVbEV` que tem o comprimento correto. Vou manter o endereço atual, a menos que me forneça o endereço correto.

**2. Auto-compound server-side é impossível sem chave privada do usuário:** O Meteora DLMM exige assinatura do dono da posição para reinvestir. Uma edge function não pode assinar transações do usuário — ela não tem a private key. As opções reais são:
   - **Opção A**: A edge function prepara a transação e envia via push notification para o usuário assinar no app (requer infraestrutura adicional)
   - **Opção B**: A edge function marca os registros pendentes e o reinvestimento é feito client-side quando o usuário abre o app (mais prático para MVP)
   - **Opção C**: Criar uma edge function que tenta usar o `@meteora-ag/dlmm` SDK para claim fees e reinvestir, mas que necessitaria de um keypair delegado (complexidade alta)

**Recomendo Opção B** para o MVP — é segura e funcional.

### CORREÇÃO 1 — Instalar e integrar SDK Meteora real

**Instalar**: `@meteora-ag/dlmm`

**Arquivo: `src/services/solana/meteoraFarming.ts`** — reescrito com SDK real:
- Importar `DLMM` do `@meteora-ag/dlmm`
- `getPoolsInfo()`: usar `DLMM.create(connection, poolAddress)` para buscar dados reais (TVL, bins ativos, fee rate)
- Pool addresses mantidos: SOL/USDC (`BVRby...`), SOL/USDT (`HWg7y...`), USDT/USDC (`ARwi1...`)

### CORREÇÃO 2 — Depósito real via Meteora

**Arquivo: `src/services/solana/meteoraFarming.ts`** — `addLiquidity`:
- Criar instância DLMM via `DLMM.create(connection, poolPubkey)`
- Buscar active bin via `dlmmPool.getActiveBin()`
- Calcular bin range (ex: ±10 bins do active bin)
- Criar posição via `dlmmPool.initializePositionAndAddLiquidityByStrategy()`
- Assinar transação via `signTransaction` do Privy
- Enviar e confirmar via `connection.sendRawTransaction()`

### CORREÇÃO 3 — Resgate real via Meteora

**Arquivo: `src/services/solana/meteoraFarming.ts`** — `removeLiquidity`:
- Buscar posições do usuário via `dlmmPool.getPositionsByUserAndLbPair(userPubkey)`
- Para cada posição, chamar `dlmmPool.removeLiquidity()` com `shouldClaimAndClose: true`
- Assinar e enviar transação

### CORREÇÃO 4 — Cálculo de rendimento acumulado

**Arquivo: `src/services/solana/meteoraFarming.ts`** — nova função `getUserPositionValue`:
- Buscar posições on-chain do usuário na pool
- Calcular valor total atual das posições (token X + token Y)
- Comparar com o total depositado salvo no Supabase
- Retornar earnings = valor atual - valor depositado

**Arquivo: `src/hooks/useMeteoraFarming.ts`**:
- Adicionar `poolEarnings: Record<string, { tokenA: number; tokenB: number } | null>`
- Calcular earnings ao carregar dados, substituindo "Calculando..." pelo valor real

**Arquivo: `src/components/dex/FarmingPools.tsx`**:
- Exibir rendimento real em vez de "Calculando..."

### CORREÇÃO 5 — Edge Function auto-compound (Opção B)

**Arquivo: `supabase/functions/auto-compound/index.ts`**:
- Buscar registros de `farming_deposits` onde `auto_compound = true`
- Para cada registro, verificar se `last_compound_at` é null ou > 24h atrás
- Marcar como `pending_compound = true` (novo campo na tabela)
- Atualizar `last_compound_at`

**Migration**: adicionar campo `pending_compound boolean default false` na tabela `farming_deposits`

**Arquivo: `src/hooks/useMeteoraFarming.ts`**:
- Ao carregar dados, verificar se há `pending_compound = true`
- Se houver, executar o reinvestimento client-side (claim fees via Meteora → swap via Jupiter → re-deposit)
- Após sucesso, marcar `pending_compound = false`

**Config**: adicionar `[functions.auto-compound]` no `config.toml` + cron schedule via SQL

### Arquivos alterados (somente)
1. `src/services/solana/meteoraFarming.ts` — SDK real
2. `src/hooks/useMeteoraFarming.ts` — earnings + auto-compound client-side
3. `src/components/dex/FarmingPools.tsx` — exibir rendimento real
4. `supabase/functions/auto-compound/index.ts` — nova edge function
5. `supabase/config.toml` — registrar edge function
6. Migration — campo `pending_compound`

