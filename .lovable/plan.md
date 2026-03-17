

## Plano: Farming com Meteora DLMM + Reinvestimento Automático

### Resumo

Remover toda a lógica EVM/Supabase-based do farming e reconstruir com integração Meteora DLMM na Solana. Adicionar toggle de reinvestimento automático por pool/wallet com persistência no Supabase.

### Arquivos a REMOVER/REESCREVER

- `src/services/dex/farmingService.ts` — lógica EVM com Supabase pools table
- `src/hooks/useFarming.ts` — hook antigo baseado no farmingService
- `src/components/dex/FarmingPools.tsx` — UI antiga com termos técnicos (LP, APY, Stake)
- `src/components/mining/YieldFarmingCard.tsx` — card EVM com ethers.js
- `src/hooks/useYieldFarming.ts` — hook EVM com ethers.js e CONTRACT_ADDRESSES

### Tabela Supabase: `farming_deposits`

```sql
CREATE TABLE public.farming_deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address text NOT NULL,
  pool text NOT NULL,
  amount_token_a numeric NOT NULL DEFAULT 0,
  amount_token_b numeric NOT NULL DEFAULT 0,
  auto_compound boolean NOT NULL DEFAULT false,
  last_compound_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.farming_deposits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert farming deposits"
  ON public.farming_deposits FOR INSERT TO public
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE POLICY "Anyone can read farming deposits"
  ON public.farming_deposits FOR SELECT TO public
  USING (true);

CREATE POLICY "Anyone can update own farming deposits"
  ON public.farming_deposits FOR UPDATE TO public
  USING (wallet_address IS NOT NULL AND length(wallet_address) > 30)
  WITH CHECK (wallet_address IS NOT NULL AND length(wallet_address) > 30);

CREATE INDEX idx_farming_deposits_wallet ON public.farming_deposits (wallet_address, pool);
```

### Arquivos a CRIAR

**1. `src/services/solana/meteoraFarming.ts`**
- Serviço de integração com Meteora DLMM via `@meteora-ag/dlmm`
- Pools hardcoded: SOL/USDT, SOL/USDC, USDT/USDC com seus endereços DLMM reais
- Funções: `getPoolInfo(poolAddress)`, `addLiquidity(connection, signTx, poolAddress, amountA, amountB)`, `removeLiquidity(connection, signTx, poolAddress, positionPubkey)`, `getPositions(connection, walletAddress)`
- Usa `Connection` com `VITE_SOLANA_RPC_URL`

**2. `src/hooks/useMeteoraFarming.ts`**
- Hook unificado expondo:
  - `pools` — lista das 3 pools com dados on-chain (TVL estimado, rendimento estimado)
  - `userDeposits` — depósitos do usuário buscados do Supabase + saldos on-chain
  - `deposit(pool, amountA, amountB)` — deposita via Meteora, salva no Supabase
  - `withdraw(pool)` — resgata via Meteora
  - `toggleAutoCompound(pool, enabled)` — salva preferência no Supabase
  - `autoCompoundSettings` — estado do toggle por pool, buscado do Supabase
  - `isLoading`, `isDepositing`, `isWithdrawing`
- Usa `signTransaction` do `UnifiedWalletContext`

**3. `src/components/dex/FarmingPools.tsx` (REESCRITO)**
- Texto explicativo no topo: "Deposite nos grupos de investimento e ganhe rendimento todo dia..."
- Lista dos 3 grupos de investimento em cards
- Cada card mostra:
  - Nome do grupo (ex: "SOL / USDT")
  - Rendimento estimado (~X% ao ano)
  - Saldo depositado (se houver)
  - Rendimento acumulado (se houver)
  - Toggle "Reinvestimento Automático" com descrições contextuais
  - "Último reinvestimento: há X horas" quando ativado
  - Botões "Depositar" e "Resgatar"
- Input de valores para depositar (amount token A e token B)
- Se não conectado: "Conecte sua carteira Whaile para começar"
- Linguagem: "Grupo de investimento", "Depositar", "Resgatar", "Rendimento estimado", "Rendimento acumulado"

**4. `src/components/earn/EarnFarming.tsx` (ATUALIZADO)**
- Atualizar título e descrição para linguagem simplificada

### Detalhes técnicos

**Meteora DLMM Pools (mainnet):**
- SOL/USDC: buscar o pool mais líquido via Meteora API `https://dlmm-api.meteora.ag/pair/all` filtrando por mints
- SOL/USDT: idem
- USDT/USDC: idem
- Alternativa: hardcode dos endereços mais populares e usar `DLMM.create(connection, poolAddress)` do SDK

**Token mints (Solana mainnet):**
- SOL: nativo (wrapped = `So11111111111111111111111111111111111111112`)
- USDC: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`
- USDT: `Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB`

**Auto-compound:**
- O toggle salva `auto_compound = true/false` na tabela `farming_deposits`
- A execução real do reinvestimento automático seria feita por um cron job (edge function futura) — nesta fase, o MVP apenas salva a preferência e exibe o estado
- O campo `last_compound_at` é atualizado quando o reinvestimento é executado

### Arquivos NÃO alterados
- Quick Trade, Staking, Header, Onboarding — intocados
- Outras tabs do Earn — intocadas

