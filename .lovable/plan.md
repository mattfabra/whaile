## Objetivo

Reorganizar a aba **Renda Real** do Earn Hub em exatamente **3 cards** com narrativa em PT-BR, removendo a dependência de Ondo USDY (restrição geográfica para brasileiros) e aproveitando os hooks já existentes (`useMapleLending`, `useKaminoLending`, mais a parte Meteora).

## Estrutura final da aba Renda Real

```text
Renda Real
├── 🇺🇸 Renda Fixa Americana   → Maple Finance (syrupUSDC)
├── 💵 Dólar Rendendo           → Kamino USDC lending
└── 🛡️  Investimento Protegido → 70% Maple + 30% Meteora USDC (exclusivo Whaile)
```

Toda a estrutura antiga de "Conservador / Moderado / Arrojado" sai. O `MarginfiCard` e o `MeteoraVaultCard` deixam de aparecer aqui (continuam existindo no código, mas fora desta aba).

## Mudanças por arquivo

### 1. `src/components/earn/EarnRealYield.tsx` (reescrita)
- Remover `ConservadorSection`, `ModeradoSection`, `ArrojadoSection`, `ProtectedInvestmentSection`.
- Renderizar diretamente, na ordem:
  1. `<RendaFixaAmericanaCard />`
  2. `<DolarRendendoCard />`
  3. `<InvestimentoProtegidoCard />`
- Manter o cabeçalho "Renda Real" e o footer "Tesouro Selic tokenizado — Em breve".

### 2. `src/components/earn/RendaFixaAmericanaCard.tsx` (novo)
- Baseado em `MapleCard.tsx`, mas com nova narrativa:
  - Título: **"Renda Fixa Americana"**
  - Descrição: *"Empreste seu dólar para instituições e receba juros mensais."*
  - Rendimento exibido: **~6–10% a.a. em USDC** (usar 8% a.a. nas simulações).
- Mostra saldo via `useMapleLending().balance` (já é syrupUSDC convertido em USDC).
- Mostra rendimento estimado em USDC **e** equivalente em R$ (via `useUsdBrlRate`).
- Botões "Investir agora" / "Resgatar" usam `GenericInvestModal` / `GenericRedeemModal` já existentes (que já usam `deposit`/`withdraw` do hook → assinam via `useUnifiedWallet`/`useSolanaSign`, fecham com toast e disparam `portfolio-updated`).

### 3. `src/components/earn/DolarRendendoCard.tsx` (novo)
- Baseado no card Kamino dentro de `ModeradoSection.tsx`, com narrativa nova:
  - Título: **"Dólar Rendendo"**
  - Descrição: *"Seu dólar trabalhando com segurança, como uma poupança em dólar."*
  - Rendimento exibido: **~5–8% a.a. em USDC** (usar 6,5% a.a. nas simulações).
- `useKaminoLending` para saldo, depósito e resgate.
- Reutiliza `InvestKaminoModal` e `RedeemKaminoModal` (já fecham após confirmação on-chain e disparam `portfolio-updated`). Ajustar apenas a APY exibida nesses modais para refletir a faixa nova.

### 4. `src/components/earn/InvestimentoProtegidoCard.tsx` (novo, substitui `ProtectedInvestmentSection.tsx`)
- Card "Exclusivo Whaile" com narrativa:
  - *"Maior parte protegida rendendo juros, menor parte turbinando o rendimento."*
  - Rendimento alvo: **~12–18% a.a.** (usar 15% nas simulações).
- Saldo lido de `rwa_investments` filtrando os assets **`PROTECTED-MAPLE`** e **`PROTECTED-METEORA`** (não mais `PROTECTED-ONDO`).
- Abre um novo modal `InvestProtectedModal` (ver passo 5).

### 5. `src/components/earn/InvestProtectedModal.tsx` (refatorar)
- Trocar a etapa de Ondo (`USDC → USDY`) pela etapa Maple:
  - 70% do valor → `useMapleLending().deposit(ondoPart)` (faz o swap USDC → syrupUSDC via Jupiter, já com assinatura correta e refetch).
  - 30% do valor → permanece em USDC para a Meteora pool. Manter o registro em `rwa_investments` como `PROTECTED-METEORA`.
  - Substituir a inserção `PROTECTED-ONDO` por `PROTECTED-MAPLE` (com `tx_hash` retornado pelo deposit).
- Modal só fecha (mostra `success`) quando o `deposit` retorna `success: true`. Toast de sucesso permanece. Disparar `portfolio-updated`.
- Se a parte Maple falhar, mostrar erro e não persistir nada.

### 6. Arquivos a remover do uso (não precisam ser apagados, apenas desreferenciados)
- `ConservadorSection.tsx`, `InvestUSDYModal.tsx`, `RedeemUSDYModal.tsx`, `useUSDYBalance.ts`: deixam de ser importados em `EarnRealYield`. Podem ser removidos do projeto se confirmado que não são referenciados em mais nenhum lugar (verificar com `rg` antes de deletar).
- `ModeradoSection.tsx`, `ArrojadoSection.tsx`, `ProtectedInvestmentSection.tsx`: substituídos pelos novos cards.

## Garantias de UX em todos os 3 cards

- **Equivalente em R$**: usar `useUsdBrlRate().rate` em saldo e simulações de 6m/1a.
- **Assinatura**: deposit/withdraw já passam por `useSolanaSign` (Maple via `useJupiterSwap`, Kamino via `sendKaminoTransaction`), que usa `useUnifiedWallet` — mesmo padrão de Liquidez/Staking.
- **Modal fecha após confirmação on-chain**: os modais genéricos/Kamino/Protegido só setam `success=true` após o `deposit/withdraw` retornar `success: true` (já é o comportamento atual).
- **Toast de sucesso**: usar `toast.success` do `sonner` (já em uso).
- **Saldo atualiza sem reload**: cada hook (`useMapleLending`, `useKaminoLending`) faz `refetch` no evento `portfolio-updated`, disparado pelos próprios deposits/withdraws. O Protegido escuta o mesmo evento.

## Observação sobre o Investimento Protegido

A parte Meteora hoje só registra um row em `rwa_investments` sem executar transação on-chain (o código atual já faz isso). Manter esse comportamento por enquanto — o ajuste para integrar Meteora DLMM real fica fora deste escopo, mas o card já está preparado para receber essa execução no futuro (mesmo padrão dos outros: hook → assinatura → refetch).

## Sem migração de banco

A tabela `rwa_investments` já aceita qualquer string em `asset`. Apenas mudamos os valores gravados de `PROTECTED-ONDO` para `PROTECTED-MAPLE`. Posições antigas com `PROTECTED-ONDO` deixarão de aparecer no novo card; se necessário, posso adicionar uma leitura legacy que soma `PROTECTED-ONDO` ao saldo "protegido" para não quebrar quem já investiu — confirmar se quer essa retrocompatibilidade.
