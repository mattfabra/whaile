## Investigação: fontes de verdade por tipo de posição

Mapeei cada hook que alimenta `usePositionsSnapshot` (que é o que o card "Posições Ativas" da Home usa) para responder a sua pergunta antes de mudar qualquer linha.

| Tipo | Hook | Fonte primária | Usa cache local? |
|---|---|---|---|
| Staking (bSOL/JitoSOL) | `useSolanaStaking` | **On-chain** (SPL token balances) | Não |
| Lending (Kamino) | `useKaminoLendingPositions` | **On-chain** (Kamino obligation) | Não |
| Farming | `useMeteoraFarming` | **Supabase** (`farming_deposits`) | Não |
| Liquidez (Meteora) | `useMeteoraLiquidity` | **On-chain + Supabase** (`farming_deposits`) | ⚠️ Sim — `localStorage`/`sessionStorage` (`meteora-liq-cache:<wallet>`) só para o **estado inicial** anti-flicker |
| Renda Real (Kamino/Maple/Protegido) | `useKaminoUsdc`, `useMapleSyrup`, `useProtectedRwa` | **Supabase** (`rwa_investments`) + on-chain | ⚠️ Sim — `rwaBalanceCache` (localStorage) como **fallback** quando RPC erra E DB retorna 0 |

### Diagnóstico do "aparece num dispositivo, não aparece no outro"

**Boa notícia:** o cache local **nunca é fonte primária**. Em todos os hooks acima, o `useEffect` dispara um fetch on-chain/Supabase imediatamente ao montar, e o resultado sobrescreve o cache. Em um dispositivo novo:
- Staking/Lending: lê on-chain → aparece sem depender de nada local.
- Farming: lê Supabase → aparece sem depender de nada local.
- Liquidez/RWA: cache começa vazio, fetch fresh roda, posição aparece quando o fetch volta.

**Onde ainda há risco real cross-device:**

1. **Liquidez (Meteora)** — `getAllUserLiquidityPositionsOnchain` é um `getProgramAccounts` que pode demorar 15-30s ou falhar na Helius. Se falhar no dispositivo B e não houver `farming_deposits` correspondente no Supabase, a posição não aparece até retry. Isso **não é cache local**, é só latência de RPC.

2. **RWA** — se o RPC erra E `rwa_investments` está vazio no Supabase, no dispositivo A o `rwaBalanceCache` mascara o problema mostrando o último valor conhecido; no dispositivo B (cache vazio) a posição some. Isso **mascara um bug real de Supabase**, não um problema de fonte de verdade.

3. **Liquidez (cache anti-flicker)** — se o usuário fizer withdraw no dispositivo A, o dispositivo B vai mostrar a posição com o saldo antigo por ~1 segundo até o fetch fresh chegar. Não é divergência permanente.

4. **Não relacionado ao snapshot:** `useWalletPersistence`, `useLendingState` e `loadLendingPositions` ainda salvam `assets`/`lendingPositions`/`borrowingPositions` em localStorage — mas esses dados alimentam **telas legadas do "wallet simulator"**, não o card de Posições Ativas. Vale confirmar que nenhuma tela ativa está lendo só desse cache.

### Resposta direta à sua pergunta

> Existe alguma posição que hoje depende de localStorage para aparecer?

**Não como fonte primária.** Em qualquer dispositivo, a posição aparece a partir de Supabase ou on-chain. O localStorage só é usado para:
- (a) priming visual instantâneo no Meteora (1ª renderização),
- (b) fallback no RWA quando RPC erra E DB está vazio.

A reclamação de "aparece num device, não no outro" provavelmente tem outra causa: **latência de RPC** (Helius lento em discovery de LB pairs) ou **falha de gravação no Supabase** em um depósito anterior (a row de `rwa_investments`/`farming_deposits` não foi criada). O cache local está mascarando esse bug no dispositivo onde o usuário depositou.

### Plano proposto (em ordem, com gates)

**Etapa 1 — Confirmar a hipótese antes de mudar código (não-destrutivo)**

Adicionar logs temporários em `useMeteoraLiquidity` e nos 3 hooks RWA imprimindo, a cada refresh: `{ wallet, onchainResult, dbRowCount, cacheValue, finalBalance }`. Pedir para você abrir o app no dispositivo onde a posição **não aparece** e mandar o console — assim sabemos se é Supabase vazio, RPC falhando, ou outra coisa.

**Etapa 2 — Após confirmar, aplicar a correção certa**

Possíveis caminhos dependendo do que os logs mostrarem:

- Se `farming_deposits`/`rwa_investments` está vazio no Supabase mesmo após depósito → corrigir a gravação na hora do depósito (root cause real).
- Se RPC Helius está timing out → aumentar timeout/retry em `getAllUserLiquidityPositionsOnchain` e nos fetchers RWA, e mostrar estado "carregando" claro em vez de vazio.
- Se quiser garantia total de paridade cross-device → remover o `rwaBalanceCache` como fallback (manter só priming visual) para que qualquer divergência apareça imediatamente em vez de ficar escondida.

**Etapa 3 — Limpeza opcional**

Auditar se alguma tela ativa (não simulador) lê `assets`/`lendingPositions` do localStorage via `useWalletPersistence`/`useLendingState`. Se sim, migrar pra Supabase/on-chain.

### Por que não corrigir agora direto

Mexer no fallback do RWA ou na hidratação do Meteora **sem confirmar a causa** pode:
- piorar UX (posição some por 3s a cada refresh em vez de aparecer instantânea),
- esconder ainda mais o bug real (se for Supabase write falhando, a posição vai sumir nos dois dispositivos depois da mudança).

Por isso o passo 1 é instrumentação, não fix.