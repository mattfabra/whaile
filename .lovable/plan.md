# Plano: Reescrever o Swap do Zero  
  
so para voce saber, eu publiquei o projeto na web, tudo bem lovable?

## Diagnóstico real (confirmado agora)

Testei o `jupiter-proxy` ao vivo: **retornou status 200 com cotação real** (0.01 SOL → 0.819 USDT via Whirlpool). O proxy funciona. A API do Jupiter funciona. O problema está **100% no frontend**.

### Causa raiz #1 — Botão de swap travado (tela)

O `SwapActionSection` e o `handleConfirm` em `useSwapPanelState` bloqueiam se `fromCryptoPrice <= 0` ou `toCryptoPrice <= 0`. Esses preços vêm do **CoinGecko**, que está falhando com `Failed to fetch` (visível nos logs do console). Resultado: mesmo com cotação Jupiter válida, o botão fica permanentemente desabilitado porque CoinGecko retorna array vazio → price = 0.

**O swap nunca deveria depender do CoinGecko.** A cotação do Jupiter já tem tudo que é necessário.

### Causa raiz #2 — Alfred "Processando" infinito

O executor chama `jupiterService.getQuote()` e `executeSwap()`. Se o proxy retorna dados válidos (confirmado), o problema está na etapa de assinatura (`signVersionedTransaction`) ou na deserialização da transação. Pode estar falhando silenciosamente sem propagar o erro adequadamente ao modal.

## O que será reescrito

### 1. `src/services/solana/jupiterService.ts` — Reescrever do zero

- Manter: `callJupiterProxy`, `TOKEN_MINTS`, `getQuote`, `executeSwap`, `loadTokenList`
- **Corrigir**: `callJupiterProxy` — usar `fetch` direto em vez de `supabase.functions.invoke()` (mais previsível, sem problemas de extração de erro do SDK)
- **Corrigir**: Parse do quote — o novo Jupiter v1 não tem `feeAmount` em todo swapInfo, tratar como opcional
- **Adicionar**: Timeout de 10s para quote, 20s para swap
- **Manter**: Lista ampla de tokens com fallback + enriquecimento em background
- **Manter**: Tipos exportados (QuoteResult, JupiterQuoteResponse, etc.)

### 2. `src/hooks/useJupiterSwap.ts` — Simplificar

- **Manter**: debounce, auto-refresh, estados (quote, isLoadingQuote, quoteError, isExecuting)
- **Corrigir**: Timeout de segurança — se quote demorar > 12s, cancelar e mostrar erro
- **Manter**: executeSwap com save to DB + portfolio event

### 3. `src/components/trading/quick-trade/useSwapPanelState.ts` — Eliminar dependência do CoinGecko

- **REMOVER**: `fromCryptoPrice <= 0 || toCryptoPrice <= 0` como bloqueador do botão
- O botão habilita quando: `fromCrypto && toCrypto && parsedAmount > 0 && isSufficientBalance && jupiterQuote !== null`
- Preço de câmbio: calcular direto do Jupiter quote (`outputAmount / inputAmount`)
- **Manter**: saldo on-chain via `useOnchainAssets`, Whaile fee
- **Manter**: `handleMaxClick` com reserva de SOL para gas

### 4. `src/components/trading/quick-trade/SwapActionSection.tsx` — Atualizar disabled logic

- Remover `fromCryptoPrice <= 0 || toCryptoPrice <= 0`
- Botão habilita com: `fromCrypto && toCrypto && parsedAmount > 0 && isSufficientBalance && !!jupiterQuote`

### 5. `src/components/trading/quick-trade/TradingConfirmationDialog.tsx` — Hardening

- **Adicionar**: Timeout de 30s no handleConfirm com mensagem clara
- **Corrigir**: Se `getQuote` falhar, mostrar toast de erro e sair do loading (não ficar em "Processando" infinito)
- **Manter**: Whaile fee, signVersionedTransaction, save to DB

### 6. `src/hooks/useAlfredOperationExecutor.ts` — Hardening do swap

- **Adicionar**: Timeout de 45s no `executeSwap` — se exceder, retorna `{ success: false, error: 'Operação demorou demais...' }`
- **Corrigir**: Wrap signing step em try/catch separado para capturar erros do Privy provider
- **Manter**: Parsing robusto de tokens, aliases, DB save, Whaile fee, portfolio event

### 7. `src/components/alfred/AlfredConfirmationModal.tsx` — UX completa

- **Adicionar**: Timeout visual — após 30s de "Processando", mostrar "A operação está demorando. Você pode cancelar e tentar novamente."
- **Manter**: Layout, Whaile fee display, WhatsApp notification

## O que NÃO muda

- `supabase/functions/jupiter-proxy/index.ts` — funciona perfeitamente, não tocar
- `src/services/solana/signTransaction.ts` — correto
- `src/contexts/UnifiedWalletContext.tsx` — correto
- `src/hooks/useOnchainAssets.ts` — correto
- `src/hooks/useJupiterTokenList.ts` — correto
- `src/components/trading/quick-trade/CryptoDropdown.tsx` — correto (tokens carregam via fallback)

## Detalhes técnicos

### callJupiterProxy — nova implementação com fetch direto

Em vez de `supabase.functions.invoke()` (que tem comportamento inconsistente de extração de erro entre versões do SDK), usar `fetch` direto para a edge function:

```
const url = `${SUPABASE_URL}/functions/v1/jupiter-proxy`
const response = await fetch(url, { method: 'POST', headers: { apikey, 'Content-Type': 'application/json' }, body })
const data = await response.json()
if (!response.ok) throw new Error(data.error || 'Proxy error')
return data
```

Isso elimina a camada de abstração do SDK e dá controle total sobre o error handling.

### Timeout com AbortController

```
const controller = new AbortController()
setTimeout(() => controller.abort(), timeoutMs)
fetch(url, { ...options, signal: controller.signal })
```

## Arquivos alterados (7)

1. `src/services/solana/jupiterService.ts`
2. `src/hooks/useJupiterSwap.ts`
3. `src/components/trading/quick-trade/useSwapPanelState.ts`
4. `src/components/trading/quick-trade/SwapActionSection.tsx`
5. `src/components/trading/quick-trade/TradingConfirmationDialog.tsx`
6. `src/hooks/useAlfredOperationExecutor.ts`
7. `src/components/alfred/AlfredConfirmationModal.tsx`

## Resultado esperado

- Dropdown de tokens: carrega instantaneamente (fallback, já funciona)
- Cotação: aparece em ~2s após digitar valor
- Botão "Trocar": habilita quando Jupiter retorna cotação válida (sem depender de CoinGecko)
- Confirmar na tela: busca quote fresca → assina → envia → toast de sucesso
- Alfred: confirmar → executa com timeout → extrato com Solscan link ou erro claro
- Nenhum estado "Processando" infinito em nenhum fluxo