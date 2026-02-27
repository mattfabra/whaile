

# Alfred 2.0 — Plano de Implementação

Este é um projeto grande, dividido em 5 PRs sequenciais. Abaixo está o plano completo.

---

## PR 1: Correções Críticas + Memória + Streaming

### 1.1 Corrigir bug do System Prompt
**Arquivo:** `supabase/functions/alfred-chat/index.ts` (linha 155)
- Mudar `return basePrompt;` para retornar a variável com o prompt completo (que já está montada na linha 58 como template literal, mas nunca é retornada)
- A função já constrói `basePrompt + profileSpecificStyle + resto das regras` mas retorna apenas `basePrompt`

### 1.2 Criar tabelas de memória de conversa
**Migração SQL:**
- `conversation_sessions` (id uuid PK, user_id uuid NOT NULL, created_at timestamptz, updated_at timestamptz)
- `conversation_messages` (id uuid PK, session_id uuid FK, role text NOT NULL, content text NOT NULL, metadata jsonb DEFAULT '{}', created_at timestamptz)
- RLS: usuários só acessam suas próprias sessões/mensagens
- Índice em session_id + created_at

### 1.3 Refatorar edge function para streaming + memória
**Arquivo:** `supabase/functions/alfred-chat/index.ts`
- Aceitar `messages[]` (histórico completo) em vez de `userMessage` string única
- Aceitar `sessionId` para persistência
- Salvar mensagens na tabela `conversation_messages` via supabase client (service_role)
- Retornar como `text/event-stream` (SSE) em vez de JSON completo
- Manter fallback não-streaming para compatibilidade

### 1.4 Atualizar serviço frontend
**Arquivo:** `src/services/alfred/alfredService.ts`
- Criar `streamAlfred()` que consome SSE token-by-token
- Manter `queryAlfred()` como fallback

### 1.5 Atualizar hook e UI para streaming
**Arquivos:** `src/hooks/useAlfredChat.ts`, `src/components/alfred/AlfredChat.tsx`
- Gerenciar `sessionId` (criar ao iniciar conversa, persistir)
- Enviar histórico de mensagens para a edge function
- Renderizar resposta progressivamente (atualizar último message conforme tokens chegam)

### 1.6 Adicionar governança ao System Prompt
- Adicionar seção "LIMITES INEGOCIÁVEIS DO ALFRED" ao prompt completo
- Incluir todas as restrições listadas (sem aconselhamento financeiro, sem execução automática, etc.)

---

## PR 2: Intent Engine Estruturado

### 2.1 Criar tipos de Intent
**Novo arquivo:** `src/types/alfredIntents.ts`
- Definir `AlfredIntent` union type: `SwapIntent | StakingIntent | LendingIntent | BorrowIntent | InsuranceIntent | PortfolioIntent | ExplanationIntent | UnknownIntent`
- Cada intent com `intent`, `confidence`, `parameters`, `missing_fields`, `message` (para respostas educativas)
- Criar Zod schemas para validação

### 2.2 Atualizar edge function para structured output
**Arquivo:** `supabase/functions/alfred-chat/index.ts`
- Adicionar modo `intent` vs `chat` no request
- No modo `intent`: usar tool calling / response_format JSON para forçar resposta estruturada
- System prompt instruindo o modelo a SEMPRE retornar JSON no schema definido
- Criar duas "rotas" na edge function: uma para intent parsing (JSON), outra para explicações (streaming text)

### 2.3 Criar Intent Processor no frontend
**Novo arquivo:** `src/services/alfred/intentProcessor.ts`
- Receber JSON do LLM
- Validar com Zod
- Se `missing_fields.length > 0` → gerar pergunta para próximo campo
- Se completo → enviar para Validation Engine
- Se confidence < 0.75 → pedir esclarecimento
- Regex como fallback apenas se LLM falhar (timeout, erro de rede, JSON inválido)

### 2.4 Refatorar useAlfredChat
**Arquivo:** `src/hooks/useAlfredChat.ts`
- Novo pipeline: `sendMessage → callIntentEngine → validateIntent → openConfirmation`
- Mover todas as funções de detecção regex para módulo separado `src/services/alfred/regexFallback.ts`
- Reduzir hook de 1333 linhas para ~300 linhas
- Pipeline claro: LLM first → Zod validate → process intent → fallback to regex only on LLM failure

---

## PR 3: Validation Engine

### 3.1 Criar Validation Engine
**Novo arquivo:** `src/services/alfred/validationEngine.ts`
- `validateSwapIntent()`: verificar saldo, calcular price impact, estimar gas
- `validateStakingIntent()`: verificar saldo, validar período mínimo/máximo
- `validateLendingIntent()`: verificar saldo
- `validateBorrowIntent()`: verificar colateral, calcular LTV, health factor
- `validateInsuranceIntent()`: validar cobertura, duração, token pagamento
- Todos retornam `{ valid: boolean, errors: string[], warnings: string[], estimatedGas?: number, priceImpact?: number }`

### 3.2 Integrar no pipeline
- Intent completo → Validation Engine → se válido → abrir pop-up → se confirmado → executar
- Se inválido → mostrar erros ao usuário, não abrir pop-up

### 3.3 Adicionar disclaimer institucional
- Em todos os pop-ups de confirmação (TransactionConfirmationDialog, BorrowingConfirmationDialog, Insurance dialogs):
  - Adicionar texto: "Alfred fornece informações e simulações. A decisão final é sempre do usuário. Operações envolvem riscos."

---

## PR 4: Segurança e Hardening

### 4.1 Implementar proteções no Intent Processor
- Confidence threshold: rejeitar < 0.75
- Bloqueio se `missing_fields.length > 0` (nunca executar incompleto)
- Bloqueio se JSON inválido do LLM
- Bloqueio se intent não reconhecida (`UnknownIntent`)
- Sanitização de input (strip HTML, limitar comprimento)

### 4.2 Timeout e rate limiting
- Timeout de 30s na chamada LLM
- Debounce no envio de mensagens (500ms)

### 4.3 Logs auditáveis
- Salvar em `conversation_messages.metadata`: intent detectado, confidence, validation result, ação executada
- Nunca logar dados sensíveis (chaves privadas, etc.)

### 4.4 Anti-prompt-injection
- Input sanitization antes de enviar ao LLM
- System prompt com instruções anti-injection
- Validar que resposta JSON do LLM está dentro do schema esperado (já feito via Zod)

---

## PR 5: Refatoração Final Frontend

### 5.1 Modularizar código
- `src/services/alfred/intentProcessor.ts` — processamento de intents
- `src/services/alfred/validationEngine.ts` — validação
- `src/services/alfred/regexFallback.ts` — regex legacy (só fallback)
- `src/services/alfred/alfredService.ts` — comunicação com backend
- `src/services/alfred/tokenNormalization.ts` — já existe, manter
- `src/hooks/useAlfredChat.ts` — hook enxuto (~300 linhas)

### 5.2 Unificar pop-ups via sistema de intent
- Criar `IntentConfirmationRouter` que recebe um `AlfredIntent` validado e abre o dialog correto
- Eliminar lógica espalhada de `setPendingBorrowingIntent`, `setPendingBlockchainInsurance`, etc.
- Um único state: `pendingIntent: AlfredIntent | null`

### 5.3 Limpeza
- Remover console.logs de debug excessivos
- Remover código morto
- Remover duplicação de `isQuestion()` (existe em 2 arquivos)

---

## Detalhes Técnicos

### Modelo LLM
O projeto já usa Hugging Face Router com `gpt-oss-20b`. Para structured output confiável, considerar migrar para **Lovable AI Gateway** (`google/gemini-3-flash-preview`) que suporta tool calling nativo. Porém, como o projeto já tem `HF_API_KEY` configurada e lógica implementada, manter HF no PR1 e avaliar migração no PR2 se o modelo atual não suportar tool calling adequadamente.

### Config TOML
Atualizar `supabase/config.toml` se novas edge functions forem criadas (ex: separar intent parsing de chat).

### Ordem de Implementação
PR1 → PR2 → PR3 → PR4 → PR5 (sequencial, cada um depende do anterior)

Cada PR será implementado com código funcional, sem mocks, e testável end-to-end.

