## Análise sincera: por que unificar é a decisão certa

Hoje, "Liquidez" e "Farming/Cofres" são tecnicamente o **mesmo produto** — mesma infra (Meteora DLMM), mesmas pools, mesmo rendimento, mesma tabela no banco (`farming_deposits`). A única diferença é uma flag `auto_compound`. Manter dois "produtos" para isso confunde o brasileiro médio que a Whaile quer atender — ele fica em dúvida, com medo de errar, e na dúvida não investe. Unificar simplifica a decisão para uma só pergunta: *"Quer reinvestir os ganhos sozinho ou prefere sacar você mesmo?"*

Vou recomendar **defaultar o toggle como ON** (reinvestir automaticamente) porque é o que rende mais e é o que um usuário leigo esperaria de uma "poupança em cripto".

---

## Respostas diretas às suas 4 perguntas

### 1. O que precisa ser migrado/unificado

**Frontend (UI consolidada):**
- `src/pages/Earn.tsx` — remover a aba "Farming", deixar só "Liquidez" (5 abas → 4)
- `src/components/earn/EarnFarming.tsx` — **deletar** (junto com o caminho `/farming` se houver)
- `src/components/earn/EarnLiquidity.tsx` — virar a tela mestra com o card explicativo do auto-reinvestimento
- `src/components/earn/SolanaLiquidityPools.tsx` — adicionar **toggle "Reinvestir automaticamente"** em cada pool (default ON), exibindo o badge correto
- `src/components/earn/Posicoes.tsx` — fundir as seções "Minha Liquidez" e "Meus Cofres Automáticos" em **uma só seção "Minha Liquidez"**, com badge "Auto-reinveste" quando aplicável e os 3 botões (Adicionar mais / Sacar rendimento / Resgatar tudo)
- `src/components/dex/FarmingPools.tsx` — **deletar** (a UI vira a `SolanaLiquidityPools` única)
- `src/components/earn/FarmingZapInDialog.tsx` — manter como o dialog único de depósito (renomear depois para `LiquidityZapInDialog`), aceitando o toggle de auto-compound

**Camada de dados (consolidação dos hooks):**
- `src/hooks/useMeteoraFarming.ts` + `src/hooks/useMeteoraLiquidity.ts` → unificados em **um só hook** `useMeteoraLiquidity` que lê **todas** as linhas de `farming_deposits` (sem filtro de prefixo) e expõe `autoCompound` como propriedade da posição
- `src/services/solana/meteoraFarming.ts` + `src/services/solana/meteoraLiquidity.ts` → manter os dois por enquanto (são complementares na lógica on-chain), mas re-exportar de um único `meteoraDLMM.ts` para o resto do app não saber da diferença
- `src/hooks/useMeteoraZapIn.ts` — passar a aceitar `autoCompound` como parâmetro do depósito

**Outros pontos que referenciam "farming" e precisam ser atualizados ou removidos:**
- `src/hooks/useAlfredOperationExecutor.ts` (linhas 568, 606, 646) — Alfred ainda diferencia. Vai passar a tratar tudo como liquidez, com auto-compound opcional
- `src/hooks/useAlfredChat.ts`, `src/services/alfred/alfredService.ts` — atualizar prompts/contexto do Alfred
- `src/components/earn/Posicoes.tsx` linha 194 (`filter(d => !d.pool.startsWith("liq-"))`) — remover esse filtro
- `src/hooks/positions/usePositionsSnapshot.ts` linha 160 — remover filtro
- `src/components/dashboard/FeatureCarousel.tsx`, `src/pages/Documentation.tsx`, `src/components/community/data.ts` — remover/atualizar menções a "Farming" como produto separado
- `src/components/routing/AppRoutes.tsx` + `LazyRoutes.tsx` — remover rota standalone se existir

**Backend (Supabase):**
- **Tabela `farming_deposits`**: NÃO precisa migração de schema. As colunas (`pool`, `auto_compound`, `pending_compound`, `last_compound_at`) servem perfeitamente ao modelo unificado.
- **Convenção de prefixo `liq-`**: pode ser **abandonada gradualmente**. Posições novas entram sem prefixo. As antigas (se aparecer alguma no futuro) continuam sendo lidas porque o hook unificado lê tudo.
- **Edge function `auto-compound`**: continua funcionando exatamente como hoje (já filtra por `auto_compound = true`, agnóstica de prefixo).

### 2. Posições existentes continuam aparecendo?

**Sim, sem problema.** Verifiquei o banco agora: `farming_deposits` está **vazia** (zero registros), então não há dados legados pra preocupar. Mas mesmo se houvesse:
- O hook unificado lê **todas** as linhas (`SELECT * WHERE wallet_address = ?`), sem filtro de prefixo
- Linhas com `pool LIKE 'liq-%'` viram posições com `autoCompound: false`
- Linhas sem prefixo viram posições com `autoCompound: true` (ou usam o valor real da coluna `auto_compound`)
- A normalização do `poolKey` (já feita em `normalizeLiquidityPoolKey`) tira o prefixo `liq-` quando existe

### 3. Como preservar o auto-compound na UI unificada

**Toggle "Reinvestir automaticamente" dentro de cada posição**, exatamente como você sugeriu. Específicamente:

- **No depósito** (`FarmingZapInDialog`): toggle bem visível, **default ON**, com microcopy:
  > *"Recomendado: seus rendimentos viram saldo automaticamente, rendendo juros sobre juros. Desligue se preferir colher manualmente."*
- **Na posição ativa** (Posicoes.tsx): badge "Auto-reinveste" + um pequeno toggle inline para ligar/desligar a qualquer momento (já existe `toggleAutoCompound` no hook de farming — vai ser portado pro hook unificado)
- **Botões da posição**: sempre os 3 — `Adicionar mais` / `Sacar rendimento` / `Resgatar tudo`. Quando auto-compound está ON, "Sacar rendimento" fica desabilitado com tooltip *"Os rendimentos já estão sendo reinvestidos sozinhos"* (ou habilitado se houver fees ainda não compostos no momento)

### 4. Riscos técnicos / perdas de funcionalidade

**Riscos baixos, mas tem que ter cuidado com 4 pontos:**

1. **Discovery on-chain duplicado**: hoje cada hook faz seu próprio `discoverPositionsWithFallback`. Após unificar, vamos ter UMA chamada de discovery por wallet, o que é melhor (menos requisições à RPC), mas precisa garantir que ela cubra **todos** os pares de pool de ambos os universos atuais. Mitigação: o conjunto de pools é o mesmo (`POOL_KEYS` em `meteoraFarming.ts`), então não há perda.

2. **Cache local**: `useMeteoraLiquidity` usa a chave `meteora-liq-cache:{wallet}`. Vamos manter essa chave, mas o cache vai passar a incluir o flag `autoCompound` — pessoas com cache antigo vão simplesmente revalidar do banco (não quebra nada).

3. **Reverse reconciliation** (linhas 320-335 do `useMeteoraLiquidity`): hoje deleta linhas órfãs do Supabase que estão com prefixo `liq-` mas não existem mais on-chain. Após unificar, esse cleanup precisa rodar para **todas** as linhas do wallet (não só `liq-*`), senão pode deletar posições de farming legítimas. Mitigação: ajustar a query de delete para considerar pool keys normalizadas em vez do prefixo.

4. **Edge function `auto-compound`** continua funcionando, mas precisamos confirmar que o serviço on-chain que ela chama (se houver) trata posições "novas" (sem prefixo) corretamente. Pelo que vi, ela só marca `pending_compound = true` e não diferencia, então OK.

**Não há perda funcional**: tudo que farming faz hoje (zap-in, claim only, withdraw, auto-compound, toggle) continua existindo na UI unificada. O Alfred mantém todos os fluxos — só passa a chamar tudo de "liquidez" e perguntar sobre auto-reinvestimento como parâmetro extra.

---

## Plano de implementação (5 fases curtas)

```text
Fase 1 — Hook unificado
  ├─ Criar useMeteoraLiquidity unificado (lê tudo, expõe autoCompound por posição)
  ├─ Adaptar useMeteoraZapIn para receber autoCompound
  └─ Manter useMeteoraFarming temporariamente como re-export (compat)

Fase 2 — UI consolidada
  ├─ EarnLiquidity vira tela mestra (com card explicativo do auto-compound)
  ├─ SolanaLiquidityPools ganha toggle "Reinvestir automaticamente" (default ON)
  └─ FarmingZapInDialog ganha o toggle no momento do depósito

Fase 3 — Aba Posições
  └─ Fundir seções "Liquidez" + "Cofres" em uma só, com badge e 3 botões por card

Fase 4 — Limpeza
  ├─ Remover aba "Farming" do Earn.tsx
  ├─ Deletar EarnFarming.tsx, FarmingPools.tsx
  ├─ Remover filtros 'liq-%' do código
  └─ Atualizar Alfred (executor + chat + service) para tratar tudo como liquidez

Fase 5 — Documentação interna
  └─ Atualizar Documentation.tsx, FeatureCarousel, community/data
```

---

## Perguntas para você antes de implementar

1. **O toggle de auto-reinvestimento deve vir ON por default no depósito?** (minha recomendação: sim, é o que mais rende e é mais "poupança automática")
2. **Quer manter um pequeno texto "Como funciona o reinvestimento" na tela de Liquidez** (igual ao que existe hoje no Cofre) ou prefere remover essa explicação de vez para simplificar?
3. **Quero manter os arquivos de service `meteoraFarming.ts` e `meteoraLiquidity.ts` separados internamente** (já que ambos têm lógica on-chain testada) — só consolido a interface pelo hook. OK?
