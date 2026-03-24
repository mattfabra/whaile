

## Plano: 5 Correções na Renda Real (USDY)

### Correção 1 — Salvar tx_hash corretamente

**Problema**: O hook `useJupiterSwap` retorna `{ success: true }` sem o `txSignature`. O modal salva `tx_hash: null`.

**Solução**: Modificar `useJupiterSwap.ts` para retornar `txSignature` no resultado do `executeSwap`:
- Alterar o return de `{ success: true }` para `{ success: true, txSignature: result.txSignature }`
- Atualizar a interface `UseJupiterSwapReturn` para incluir `txSignature` no retorno

Modificar `InvestUSDYModal.tsx` para usar o `txSignature` retornado ao salvar no Supabase.

### Correção 2 — Cotação USD-BRL via AwesomeAPI

**Arquivo**: `src/hooks/useUsdBrlRate.ts` (novo)
- Hook que busca `https://economia.awesomeapi.com.br/json/last/USD-BRL`
- Retorna `{ rate, isLoading }` com cache de 5 minutos

**Arquivo**: `src/components/earn/USAAssets.tsx`
- Importar o hook e exibir o equivalente em reais do saldo USDY
- Ex: "Seu investimento: 100.00 USDY (~R$ 560,00)"

**Arquivo**: `src/components/earn/InvestUSDYModal.tsx`
- Mostrar equivalente em reais do valor sendo investido

### Correção 3 — Simulação de rendimento dinâmica

**Arquivo**: `src/components/earn/USAAssets.tsx`
- Quando `balance > 0`, calcular e exibir:
  - "Rendimento estimado em 6 meses: X USDY (~R$ Y)"  (balance × 2.5%)
  - "Rendimento estimado em 1 ano: X USDY (~R$ Y)" (balance × 5%)

### Correção 4 — Botão "Resgatar" (USDY → USDC via Jupiter)

**Arquivo**: `src/components/earn/RedeemUSDYModal.tsx` (novo)
- Modal semelhante ao InvestUSDYModal mas invertido
- Título: "Resgatar investimento"
- Campo: "Quantidade de USDY a resgatar" (com botão "Máximo" que preenche o saldo)
- Usa `fetchQuote('USDY', 'USDC', amount)` via `useJupiterSwap`
- Ao confirmar, executa swap e salva no Supabase

**Arquivo**: `src/components/earn/USAAssets.tsx`
- Adicionar botão "Resgatar" ao lado de "Investir agora" quando `balance > 0`

### Correção 5 — Corrigir termos em inglês no card Crédito Privado

**Arquivo**: `src/components/earn/USAAssets.tsx`
- Alterar "Corporate bonds e structured credit tokenizados" para "Títulos de dívida privada e crédito estruturado de empresas americanas"

### Detalhes técnicos

- O `executeSwap` do hook retornará `{ success: boolean; error?: string; txSignature?: string }`
- AwesomeAPI é gratuita e sem autenticação: `GET https://economia.awesomeapi.com.br/json/last/USD-BRL` → `response.USDBRL.bid`
- Cálculo de rendimento é puramente visual (estimativa baseada em 5% a.a.)
- Nenhuma outra tela ou componente será alterado

### Arquivos modificados
1. `src/hooks/useJupiterSwap.ts` — retornar txSignature
2. `src/hooks/useUsdBrlRate.ts` — novo hook para cotação USD-BRL
3. `src/components/earn/InvestUSDYModal.tsx` — salvar tx_hash + mostrar R$
4. `src/components/earn/RedeemUSDYModal.tsx` — novo modal de resgate
5. `src/components/earn/USAAssets.tsx` — simulação de rendimento, botão resgatar, texto corrigido

