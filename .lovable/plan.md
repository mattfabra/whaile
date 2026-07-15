
## Objetivo

1. **Tirar o USDY do Personal Portfolio** — hoje aparece como token na carteira (Personal Portfolio). Deve aparecer só como **posição aberta** no card "Dólar Rendendo" em "Posições Ativas" e no bloco Renda Real do portfolio (igual à Renda Fixa Americana com syrupUSDC).
2. **Atualizar a consciência do Alfred** — ele ainda pensa que Dólar Rendendo = Kamino. Precisa saber que agora é **Ondo USDY** (Treasuries tokenizadas) e conseguir explicar o produto ao usuário.

---

## Mudanças

### 1. Ocultar USDY do Personal Portfolio (`src/config/knownTokens.ts`)
Adicionar entrada para o mint USDY (`A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6`) com `isInvestmentToken: true`, symbol `USDY`, name `"Dólar Rendendo"`. O filtro em `useOnchainAssets.ts` já exclui tokens com essa flag do Personal Portfolio (mesmo padrão de syrupUSDC/kUSDC/bSOL/jitoSOL).

### 2. Mostrar Dólar Rendendo como posição
- **`src/hooks/positions/usePositionsSnapshot.ts`**: adicionar `useOndoUsdyDR` ao snapshot. Ampliar o `productKey` union para incluir `"ondo-dr"` e emitir a linha `rwa-ONDO-USDY-DR` quando `ondoDR.balance > 0`. Remover o push do `kamino` como "Dólar Rendendo" (Kamino continua disponível para Emprestar/Pegar Emprestado, mas não é mais Renda Real).
- **`src/components/earn/Posicoes.tsx`** (seção "Minha Renda Real", ~linha 511): trocar `{ key: 'kamino', name: 'Dólar Rendendo', hook: kamino }` por `{ key: 'ondo-dr', name: 'Dólar Rendendo', hook: ondoDR }` usando o hook `useOndoUsdyDR`. Manter Maple e Protected.
- **`src/components/portfolio/RealYieldBlock.tsx`**: trocar a linha do Kamino pela linha do Ondo USDY-DR (`tokenLabel: "<balance> USDY"`, usando `useOndoUsdyDR` no lugar de `useKaminoUsdc`).

### 3. Atualizar consciência do Alfred (`supabase/functions/alfred-chat/index.ts`)
Reescrever a seção de Renda Real (linhas ~189-205) e a desambiguação Kamino (~222-244):

- **Produto 1 (Dólar Rendendo)**: agora é **Ondo Finance USDY**, ~4,5% a.a., lastreado em títulos do Tesouro dos EUA de curto prazo. `productKey: ondo-dr`.
- Manter Renda Fixa Americana (Maple) e Investimento Protegido (recalibrar mistura se necessário — sugestão: 70% Ondo USDY + 30% Maple, ~5,6% a.a. média).
- **Desambiguação Kamino**: Kamino não é mais Renda Real. Kamino agora é **exclusivamente** Emprestar/Pegar Emprestado (SOL/USDT/USDC). Qualquer pedido "quero render USDC / dólar rendendo" roteia para `renda_real` com `productKey: ondo-dr` (Ondo USDY), **não** Kamino.
- Adicionar bloco explicativo curto sobre Ondo/USDY que o Alfred pode usar quando o usuário perguntar "o que é isso?":
  > USDY é um token emitido pela Ondo Finance, lastreado 1:1 em títulos do Tesouro americano (T-Bills) de curto prazo e depósitos bancários. O rendimento (~4,5% a.a.) vem dos juros pagos pelo governo dos EUA e é distribuído automaticamente via *rebase* (o preço do USDY sobe em relação ao USD ao longo do tempo). Regulado, auditado, resgate a qualquer momento.
- Atualizar a lista de "NUNCA mencione" — remover `Ondo` e `USDY` de lá; adicionar `Kamino Renda Real` / `Kamino USDC yield`.
- Atualizar template de resposta padrão (linhas 200-204) para refletir Ondo em vez de Kamino no primeiro item.

### 4. Alfred executor (`src/hooks/useAlfredOperationExecutor.ts`)
Já foi apontado para Ondo em turnos anteriores — confirmar que o mapeamento `productKey → hook` usa `ondo-dr` (ou string equivalente) chamando `useOndoUsdyDR.deposit/withdraw` para Dólar Rendendo. Ajustar só se ainda houver referência a `kamino` para esse produto.

### 5. Context snapshot enviado ao Alfred
Em `src/services/alfred/alfredService.ts` o tipo `rwa[].productKey` é `"kamino" | "maple" | "protected"`. Ampliar para incluir `"ondo-dr"` e passar a chave correta em quem monta o snapshot (procurar por onde `productKey` é preenchido — provavelmente `usePositionsSnapshot` → contexto do Alfred).

---

## Detalhes técnicos

- **Não mexer** em `useKaminoUsdc.ts` — Kamino continua funcionando para Emprestar/Pegar Emprestado. Só deixa de ser exibido como "Dólar Rendendo" em Renda Real.
- **Migração de dados**: usuários antigos com posição Kamino residual (`rwa_investments` com asset `KAMINO-USDC`) continuam vendo o card via `useKaminoUsdc` **apenas** enquanto houver saldo on-chain. Como não é mais listado em Posicoes/RealYieldBlock, essas posições legacy ficam invisíveis. Se algum usuário reportar, resgatar manualmente via console ou adicionar uma linha extra opcional em Posicoes para "Kamino (legado)" — decidir caso apareça.
- **APY do Investimento Protegido**: recalcular se trocarmos Kamino por Ondo na composição (Ondo 4,5% × 0,7 + Maple 8% × 0,3 = 5,55% a.a.).

## Arquivos afetados

- `src/config/knownTokens.ts` (adicionar USDY)
- `src/hooks/positions/usePositionsSnapshot.ts` (Ondo DR no lugar de Kamino em Renda Real)
- `src/components/earn/Posicoes.tsx` (linha 511)
- `src/components/portfolio/RealYieldBlock.tsx`
- `src/services/alfred/alfredService.ts` (tipo `productKey`)
- `supabase/functions/alfred-chat/index.ts` (system prompt Renda Real + explicação Ondo)
- `src/hooks/useAlfredOperationExecutor.ts` (verificação)
