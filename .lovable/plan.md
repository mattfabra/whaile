# Plano: BRL como moeda principal + verificação de liquidez do Alfred

## Resumo

Padronizar a exibição de valores em toda a Whaile para que o **BRL seja sempre a referência principal**, com o valor secundário em USD (ou em token, conforme o caso). Stablecoins (USDC/USDT) são a exceção: USD principal + `≈ R$ X,XX` secundário. A Tarefa 2 (modal de confirmação de liquidez via Alfred) **já está implementada** — vou validar e ajustar apenas se houver desvio.

---

## Tarefa 1 — BRL principal

### Regra única de exibição

Criar um helper central que recebe `{ usdValue, symbol?, rate }` e devolve `{ primary, secondary }`:

- **Token volátil** (SOL, BTC, ETH, JUP, jitoSOL, bSOL, etc.) → `primary = "R$ 1.234,56"` + `secondary = "$237.45"`
- **Stablecoin** (USDC, USDT, DAI, PYUSD) → `primary = "$10.00"` + `secondary = "≈ R$ 52,30"`
- **Sem rate disponível** → cai pro USD direto e omite o secundário (fallback seguro)

Arquivos novos:
- `src/utils/moneyDisplay.ts` — função `formatMoneyDisplay(usd, { symbol?, rate, brlValue? })` e tipo `MoneyDisplay`
- `src/components/common/MoneyDisplay.tsx` — componente React `<MoneyDisplay value={...} symbol={...} size="lg|md|sm" />` que consome `useUsdBrlRate` internamente e renderiza primary + secondary com classes consistentes

### Limpeza dos formatters quebrados

Os helpers atuais geram `$ 1.234,56` (dólar com vírgula brasileira), o que é confuso e incorreto:

- `src/components/portfolio/utils/portfolioFormatters.ts` → reescrever para gerar `R$ 1.234,56`
- `src/components/portfolio/utils/formatters.ts` → idem (deprecar `formatBrazilianCurrency` legado)
- `src/components/portfolio/PortfolioValueHeader.tsx:21-27` → remover cópia local, usar `<MoneyDisplay>`

### Pontos de substituição (Categoria A — falta BRL)

| Arquivo | O que muda |
|---|---|
| `PortfolioValueHeader.tsx` | Substituir `formatBrazilianCurrency` local por `<MoneyDisplay>` |
| `PortfolioChartTooltipModern.tsx` | Trocar `n()` por helper novo |
| `AssetListItem.tsx` | Cada linha mostra BRL principal + USD secundário (volátil) ou inverso (stable) |
| `LockedCollateralSection.tsx` | Trocar `nValue()` local |
| `MyWalletPanel.tsx` | Adicionar valor BRL ao lado/abaixo da quantidade do token na lista |
| `DEXSwap.tsx` | Exibir BRL nos previews de entrada/saída |
| `TradingConfirmationDialog.tsx` | Resumo em BRL principal |

### Pontos de inversão (Categoria B — BRL já existe mas é secundário)

| Arquivo | Mudança |
|---|---|
| `MeteoraVaultCard.tsx` | Inverter: BRL principal, USD `~$X.XX` ao lado |
| `RwaCard.tsx` | Inverter ordem (stablecoin USDC fica USD principal + BRL secundário — RWA é dólar) |
| `GenericInvestModal.tsx` / `GenericRedeemModal.tsx` | Inverter ordem para tokens voláteis; manter atual para stablecoin |
| `RwaInvestModal.tsx` | Mantém USD principal (é renda em dólar) + BRL secundário — só ajusta visual |

### Componentes que já estão corretos (não tocar)

- `Posicoes.tsx`, `RealYieldBlock`, `ProtectedInvestmentBlock`, `LiquidityPositionsBlock`, `MyLoansBlock`, `HomeGreeting` — já mostram BRL principal corretamente

### Alfred — reforçar interpretação de moeda

Em `supabase/functions/alfred-chat/index.ts`, adicionar bloco explícito de regra (ainda não tão explícito quanto deveria):

```
INTERPRETAÇÃO DE VALORES (CRÍTICO):
- Número puro sem símbolo ("invista 50", "compra 100") → SEMPRE BRL
- "R$", "reais", "BRL" → BRL (converter para token usando preço atual)
- "$", "USD", "dólares", "dollars" → USD (converter para token)
- "0.5 SOL", "100 USDC" → quantidade em token (não converter)
Padrão default: quando ambíguo, assumir BRL.
```

Também garantir que recibos pós-operação (system prompt já tem `whaileFeeBRL`, `totalBRL`) sempre incluam BRL primeiro e USD entre parênteses.

---

## Tarefa 2 — Modal de confirmação de liquidez via Alfred

**Status:** já implementado. `src/components/alfred/AlfredChat.tsx:287-290` confirma:

> Liquidez não abre mais o LiquidityZapInDialog (que pediria escolha de par/valor): o Alfred já coletou tudo no chat, então o usuário só precisa confirmar/cancelar.

**Validação no preview** após o deploy:
1. Pedir ao Alfred "adicionar R$ 20 de liquidez em SOL/USDC"
2. Confirmar que abre o `AlfredConfirmationModal` (resumo + Confirmar/Cancelar) e não o `LiquidityZapInDialog`
3. Se algum caminho ainda abrir o modal construtor, redirecionar para `AlfredConfirmationModal`

---

## Detalhes técnicos

### Helper `formatMoneyDisplay`

```ts
type MoneyDisplay = { primary: string; secondary?: string };

const STABLECOINS = new Set(['USDC','USDT','DAI','PYUSD','USDe']);

export function formatMoneyDisplay(
  usdValue: number,
  opts: { symbol?: string; rate: number | null }
): MoneyDisplay {
  const { symbol, rate } = opts;
  const isStable = symbol && STABLECOINS.has(symbol.toUpperCase());
  const fmtUSD = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtBRL = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (!rate) return { primary: fmtUSD(usdValue) };
  const brl = usdValue * rate;
  if (isStable) return { primary: fmtUSD(usdValue), secondary: `≈ ${fmtBRL(brl)}` };
  return { primary: fmtBRL(brl), secondary: fmtUSD(usdValue) };
}
```

### Componente `<MoneyDisplay>`

Renderiza dois `<span>`: `primary` em `text-foreground font-medium` (tamanho controlado por prop `size`), `secondary` em `text-muted-foreground text-xs ml-1`. Consome `useUsdBrlRate()` por padrão; aceita `rate` por prop pra evitar dezenas de fetches.

### Onde NÃO mexer (escopo explícito)

- Lógica de execução on-chain (Privy, useSolanaSign, hooks de operação)
- Cálculos de fees, slippage, quotes
- Schemas de DB
- Modais "construtores" manuais (LiquidityZapInDialog, FarmingZapInDialog, AddLiquidityDialog, RemoveLiquidityDialog, GenericInvestModal)
- Analytics da DEX (menos prioritário — fica pra próxima rodada se for ok)

### Open questions tratadas

- `src/hooks/n.ts`: alias do Vite que aponta pra `useUsdBrlRate.ts`. Confirmado funcional, mantém.
- `PortfolioSummary` import sem uso: removo no caminho.

---

## Ordem de execução

1. Criar `moneyDisplay.ts` + `<MoneyDisplay>` (base reutilizável)
2. Consertar `portfolioFormatters.ts` e `formatters.ts` (parar de gerar `$1.234,56`)
3. Aplicar `<MoneyDisplay>` nos pontos da Categoria A (faltam BRL)
4. Inverter ordem nos pontos da Categoria B
5. Reforçar regra de interpretação BRL no system prompt do Alfred
6. Verificar fluxo de liquidez do Alfred no preview (Tarefa 2 já feita)
