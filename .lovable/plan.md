# Fase 2 — Ações Tokenizadas (xStocks) no Quick Trade

## Escopo

Adicionar aba **"Ações"** dentro do card de compra atual (Quick Trade), renomeando-o para **"Comprar Tokens"** com subtítulo *"Criptomoedas e ações tokenizadas"*. A aba Cripto (Quick Trade atual) fica intocada.

## Ações suportadas (10 xStocks via Backed Finance na Solana)

| Símbolo | Empresa | Mint (a confirmar via Jupiter) |
|---|---|---|
| AAPLx | Apple | XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp |
| TSLAx | Tesla | XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB |
| NVDAx | Nvidia | Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh |
| MSFTx | Microsoft | XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN |
| GOOGLx | Google | XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLSGZC (a validar) |
| METAx | Meta | (a resolver via Jupiter) |
| AMZNx | Amazon | (a resolver via Jupiter) |
| COINx | Coinbase | (a resolver via Jupiter) |
| MSTRx | MicroStrategy | (a resolver via Jupiter) |
| SPYx | S&P 500 ETF | (a resolver via Jupiter) |

Os mints serão resolvidos via **Jupiter token list** no bootstrap (mesmo padrão do PAXG). Se algum não estiver disponível, é ocultado do dropdown automaticamente.

## Design da aba "Ações"

```
┌───────────────────────────────────────┐
│ [ Cripto ]  [ Ações ]                 │  ← tabs
├───────────────────────────────────────┤
│ Ação                                   │
│ [🔍 Buscar ação ▼]                    │
│   AAPL — Apple            R$ 545,20   │
│   TSLA — Tesla            R$ 1.320,00 │
│   NVDA — Nvidia           R$ 890,15   │
│   ...                                  │
│                                        │
│ Pagar com  [ SOL ▼ ]                  │
│ Valor      [ 100,00 ]  R$             │
│                                        │
│ ─────────────────────────────────      │
│ Você recebe   0,1834 AAPLx             │
│ Preço médio   R$ 545,20 / AAPLx        │
│ Taxa Whaile   0,1%                     │
│                                        │
│      [ Comprar AAPLx ]                 │
└───────────────────────────────────────┘
```

**Fracionamento:** o usuário digita o valor em BRL (ou no token de pagamento). A quantidade de ações é sempre calculada e pode ser fracionada (ex: 0,1834 AAPLx). O botão fica ativo desde que haja saldo e cotação válida.

**Aviso educativo (rodapé pequeno):** *"Ações tokenizadas lastreadas 1:1 pela Backed Finance (Suíça). Negociação 24/7. Dividendos reinvestidos no preço."*

## Onde a ação aparece após compra

**Opção A escolhida:** xStocks aparecem como tokens normais em "Minha Carteira" junto com BTC/SOL/USDC. Sem seção separada nesta fase.

## Venda

- **UI:** vende pelo Quick Trade normalmente (AAPLx → USDC/SOL via Jupiter). **Zero código novo.**
- **Alfred:** adicionar intents *"vender ação"*, *"resgatar AAPL"*, etc.

## Alfred

Alfred aprende sobre ações tokenizadas:
- **Compra:** *"compra R$ 100 de Apple pagando com SOL"* → executa swap SOL → AAPLx.
- **Venda:** *"vende metade da minha Tesla"* → executa TSLAx → USDC.
- **Educação:** explica lastro Backed Finance, horário 24/7, fracionamento, tributação.

## Arquivos afetados

**Novos:**
- `src/config/xstocks.ts` — catálogo dos 10 tickers + mints + logos + nomes das empresas
- `src/components/trading/quick-trade/StocksPanel.tsx` — nova aba
- `src/components/trading/quick-trade/StockSearchDropdown.tsx` — dropdown de busca de ação
- `src/hooks/useXStocksPrices.ts` — cotação via Jupiter Price API

**Modificados:**
- `src/components/trading/QuickTrade.tsx` — adicionar `<Tabs>` Cripto/Ações; renomear título do Card
- `src/components/trading/SwapDialog.tsx` — mesmo (se abre modal com tabs)
- `src/hooks/useAlfredOperationExecutor.ts` — intents `stock_buy` / `stock_sell`
- `supabase/functions/alfred-chat/index.ts` — system prompt aprende sobre xStocks
- `src/services/solana/jupiterService.ts` — registrar decimais das xStocks (8)

## Detalhes técnicos

- **Execução:** 100% Jupiter Swap API. Nenhuma edge function nova, nenhuma tabela nova.
- **Preço em BRL:** preço USD da Jupiter × cotação USD/BRL do `useUsdBrlRate` (já existe).
- **Slippage:** 1% padrão, 3% fallback (mesmo do ouro).
- **Fee Whaile:** 0,1% (regra de Swap, não de Yield — pois ações são compra spot, não rendimento).
- **Fee buffer SOL:** aplica os 0,01 SOL padrão quando o pagamento é em SOL.
- **Sem persistência DB:** como aparece direto na carteira (opção A), não há tabela `rwa_investments` envolvida. É swap puro.
- **Sem `isInvestmentToken`:** as xStocks NÃO são marcadas como investment token, então aparecem na lista da wallet normalmente.

## Fora de escopo (fases futuras)

- Seção dedicada "Minhas Ações" com P&L por posição
- Gráfico de preço da ação
- Dividendos rastreáveis
- Mais de 10 tickers (podemos adicionar sob demanda depois)
- Imóveis tokenizados (Fase 3, adiada por falta de liquidez em Solana)
