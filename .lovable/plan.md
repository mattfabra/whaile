
# Lending + Borrow Kamino — Implementação faseada

Objetivo: destravar Lending multi-token (SOL/USDC/USDT) e Borrow completo via Kamino, com UX protetora para usuário leigo, posições sempre visíveis nas seções da Whaile (lidas on-chain), resgate funcional, e operações executáveis pelo Alfred.

Princípios:
- Tudo Kamino (mesmo protocolo do RWA "Dólar Rendendo")
- Posições lidas **on-chain** (não confiar só em DB)
- Linguagem PT-BR simples ("Garantia", "Risco de perda", "Saúde do empréstimo")
- Whaile fees: 5% no rendimento de lending, 0.1% no valor emprestado em borrow
- Alfred executa via mesmo padrão dos outros produtos (modal → Privy → confirma, sem redirect)

---

## Fase 1 — Lending multi-token (SOL + USDC + USDT)

**Backend (`kamino-ktx` edge function):**
- Generalizar `getUsdcReserve()` → `getReserveByMint(mint)` com cache por mint
- Aceitar `token` no payload de `deposit` / `withdraw` / `obligation`
- Resolver reserve dinamicamente (SOL, USDC, USDT mints)
- Suporte a wrap/unwrap de SOL quando token === SOL (KTX endpoint já lida; validar)
- `obligation` retorna `deposits: [{ token, amount }]` (array, não só USDC)

**Frontend:**
- `kaminoKtx.ts`: assinaturas aceitam `token`
- `kaminoLendingService.ts`: remover stubs "em breve" de USDT/SOL
- `KaminoLendingTab.tsx`: 3 cards (SOL/USDC/USDT) totalmente funcionais, com simulação BRL e taxa Whaile 5% no rendimento
- Hook `useKaminoLendingPositions(wallet)` — busca obligation on-chain, retorna posições por token

**Posições na Whaile:**
- Nova seção "Meus Empréstimos" no Earn Hub (padrão visual do "Renda Real")
- Card por posição com: token, valor depositado, rendimento acumulado, APY atual, botão **Resgatar**
- Resgate parcial e total ("Resgatar tudo")
- Refresh automático pós-operação

---

## Fase 2 — Borrow Kamino com proteções

**Backend (`kamino-ktx`):**
- Novos actions: `depositCollateral`, `borrow`, `repay`, `withdrawCollateral`
- `obligation` estendido: retorna `borrows: [{ token, amount, apy }]`, `collateral: [{ token, amount }]`, `healthFactor`, `liquidationPrice`

**Frontend `KaminoBorrowTab.tsx` (rebuild):**
- Fluxo guiado em 3 passos: 1) Colocar garantia → 2) Escolher quanto pegar → 3) Confirmar
- Pares: SOL/USDC como garantia → USDC/USDT emprestado
- LTV máx limitado a **50%** (Kamino permite mais, mas seguramos para usuário leigo)
- Painel sempre visível:
  - **Saúde do empréstimo** (0–100%, verde/amarelo/vermelho)
  - **Preço de liquidação em R$** ("Se SOL cair para R$ XXX, você perde sua garantia")
  - Quanto pagar hoje para zerar
- Modal de **confirmação de risco obrigatório** antes da 1ª operação:
  - 3 checkboxes: "Entendo que posso perder minha garantia", "Entendo o preço de liquidação", "Quero continuar"
- Whaile fee 0.1% no valor emprestado

**Posições na Whaile:**
- Seção "Meus Empréstimos Tomados" (separada de Lending)
- Card por posição: garantia bloqueada, valor devido, juros acumulados, health factor, preço de liquidação
- Botões: **Pagar parcial**, **Pagar tudo**, **Adicionar garantia**
- Refresh on-chain automático

---

## Fase 3 — Alfred: executar e resgatar

- `useAlfredOperationExecutor`: novos handlers `lending_deposit`, `lending_withdraw`, `borrow_open`, `borrow_repay`
- Mesma UX dos outros (modal Whaile → confirma → Privy → done, sem redirect)
- Prompt do Alfred (`alfred-chat`):
  - Catálogo atualizado com Lending multi-token + Borrow
  - Explicações em PT-BR simples sobre liquidação, garantia, health factor
  - Antes de borrow: **sempre** explicar risco e mostrar preço de liquidação em BRL
  - JSON de execução para cada operação
- Alfred pode resgatar: "resgatar meus 10 USDC do empréstimo" → executa withdraw direto

---

## Fase 4 — Monitor de saúde proativo (Alfred + WhatsApp)

- Edge function cron `borrow-health-monitor` (a cada 15min)
- Para cada posição borrow ativa: recalcula health factor on-chain
- Se < 1.2: dispara alerta WhatsApp via Z-API ("⚠️ Seu empréstimo está em risco. SOL caiu para R$ X. Pague R$ Y para evitar perder sua garantia.")
- Notificação in-app + chip de sugestão no Alfred ao abrir

---

## Detalhes técnicos

```text
kamino-ktx (edge function)
├── action: deposit       { wallet, token, amount } → tx
├── action: withdraw      { wallet, token, amount|"all" } → tx
├── action: borrow        { wallet, token, amount } → tx
├── action: repay         { wallet, token, amount|"all" } → tx
├── action: depositCollateral   { wallet, token, amount } → tx
├── action: withdrawCollateral  { wallet, token, amount } → tx
└── action: obligation    { wallet } → { deposits[], borrows[], collateral[], healthFactor, liquidationPrices{} }

DB: borrow_positions já existe (collateral_token, collateral_amount, borrowed_token, borrowed_amount, interest_rate, wallet_address) — usar para histórico/UX, mas posições reais lidas on-chain.

Whaile fees:
- Lending: 5% sobre rendimento ao resgatar (igual RWA)
- Borrow: 0.1% sobre valor emprestado no momento da operação
```

Componentes novos/alterados:
- `supabase/functions/kamino-ktx/index.ts` — generalizar reserves + novos actions
- `src/services/solana/kaminoKtx.ts` — assinaturas multi-token + borrow
- `src/services/solana/kaminoLendingService.ts` — remover stubs
- `src/hooks/lending/useKaminoLendingPositions.ts` — novo, on-chain
- `src/hooks/lending/useKaminoBorrowPositions.ts` — novo, on-chain
- `src/components/lending/KaminoLendingTab.tsx` — multi-token funcional
- `src/components/lending/KaminoBorrowTab.tsx` — rebuild com proteções
- `src/components/lending/MyLendingPositions.tsx` — novo (grid no padrão Renda Real)
- `src/components/lending/MyBorrowPositions.tsx` — novo
- `src/hooks/useAlfredOperationExecutor.ts` — handlers lending/borrow
- `supabase/functions/alfred-chat/index.ts` — prompt + JSON catalog
- `supabase/functions/borrow-health-monitor/index.ts` — novo cron (Fase 4)

---

## Ordem de entrega

Vou implementar **uma fase por turno**, pedindo aprovação visual ao fim de cada uma antes de seguir:

1. **Agora:** Fase 1 (Lending multi-token + grid de posições)
2. Depois aprovação visual: Fase 2 (Borrow + proteções)
3. Depois: Fase 3 (Alfred integration)
4. Depois: Fase 4 (Monitor proativo)

Cada fase entrega valor isolado e testável.
