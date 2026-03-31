

## Plano: Migrar Alfred AI para Lovable AI Gateway

### Visão geral

Trocar a chamada direta à API do Google Gemini pela Lovable AI Gateway (`https://ai.gateway.lovable.dev/v1/chat/completions`) usando `LOVABLE_API_KEY` (já disponível). O formato muda de Gemini nativo para OpenAI-compatible. O frontend (`alfredService.ts`) não precisa mudar — ele já lê o formato `{ token, fullText }` que a edge function emite.

### Mudança única: `supabase/functions/alfred-chat/index.ts`

**O que muda:**

1. **Remover** `GEMINI_ENDPOINT` e `GEMINI_API_KEY` — usar `LOVABLE_API_KEY`
2. **Converter** o formato de mensagens de Gemini (`contents` + `system_instruction`) para OpenAI-compatible (`messages` com role system/user/assistant)
3. **Chamar** `https://ai.gateway.lovable.dev/v1/chat/completions` com `Authorization: Bearer ${LOVABLE_API_KEY}`, model `google/gemini-2.5-flash`, `stream: true`
4. **Parsing do stream**: mudar de `parsed.candidates[0].content.parts[0].text` para `parsed.choices[0].delta.content` (formato OpenAI)
5. **Tratar erros 429/402** com mensagens amigáveis específicas
6. **Manter tudo o resto** intacto: system prompt, `fetchPortfolio`, persistência, CORS, formato de saída para o frontend

**O que NÃO muda:**

- `src/services/alfred/alfredService.ts` — já lê `{ token, fullText }` da edge function
- `src/hooks/useAlfredChat.ts` — sem alteração
- `src/components/alfred/AlfredChat.tsx` — sem alteração
- System prompt completo — preservado integralmente
- Lógica de persistência de sessão — preservada

### Detalhes técnicos

```text
ANTES (Gemini direto):
  POST https://generativelanguage.googleapis.com/.../gemini-2.0-flash:streamGenerateContent?alt=sse&key=GEMINI_API_KEY
  Body: { system_instruction, contents, generationConfig }
  Parse: candidates[0].content.parts[0].text

DEPOIS (Lovable AI Gateway):
  POST https://ai.gateway.lovable.dev/v1/chat/completions
  Headers: Authorization: Bearer LOVABLE_API_KEY
  Body: { model: "google/gemini-2.5-flash", messages: [{role:"system",...}, ...], stream: true, temperature: 0.7, max_tokens: 1024 }
  Parse: choices[0].delta.content
```

### Arquivos

| Ação   | Arquivo                                   |
|--------|-------------------------------------------|
| Editar | `supabase/functions/alfred-chat/index.ts` |

Nenhum outro arquivo é alterado.

