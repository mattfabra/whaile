
Objetivo: corrigir a falha dos endpoints do Jupiter no Quick Trade sem alterar UI, apenas a lógica de carregamento da lista de tokens.

Diagnóstico já confirmado:
- O código atual em `src/services/solana/jupiterService.ts` tenta apenas:
  1) `https://token.jup.ag/strict`
  2) `https://token.jup.ag/all`
- Timeout atual é 8s (`AbortSignal.timeout(8000)`).
- Logs atuais são genéricos e não distinguem CORS, timeout, HTTP ou parsing.
- Na telemetria de rede do preview, `https://token.jup.ag/all` está retornando `Failed to fetch`, por isso cai no fallback de 9 tokens.

Plano de implementação (somente `jupiterService.ts`):
1) Reestruturar a sequência de tentativas de endpoints
- Implementar ordem solicitada:
  1. `https://tokens.jup.ag/tokens?tags=verified`
  2. `https://token.jup.ag/strict`
  3. `https://token.jup.ag/all`
  4. fallback hardcoded (9 tokens)
- Adicionar `https://cache.jup.ag/tokens` como tentativa extra condicional para erro de CORS/rede antes do fallback final (para reduzir chance de