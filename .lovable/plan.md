## Plano: Reconstruir Alfred AI Completamente do Zero

### Visão geral

Deletar todos os arquivos do Alfred atual, recriar a edge function usando Gemini 1.5 Flash diretamente, e construir nova interface e lógica do zero conforme especificado.

### Passo 1 — Deletar arquivos Alfred atuais

**Deletar completamente:**

- `src/components/alfred/AlfredChat.tsx`
- `src/components/alfred/BorrowingConfirmationDialog.tsx`
- `src/components/alfred/DynamicPlaceholder.tsx`
- `src/components/alfred/IntentConfirmationRouter.tsx`
- `src/components/alfred/LoanValidationBanner.tsx`
- `src/components/alfred/TransactionConfirmationDialog.tsx`
- `src/services/alfred/alfredService.ts`
- `src/services/alfred/intentProcessor.ts`
- `src/services/alfred/questionDetector.ts`
- `src/services/alfred/regexFallback.ts`
- `src/services/alfred/tokenNormalization.ts`
- `src/services/alfred/validationEngine.ts`
- `src/hooks/useAlfredChat.ts`
- `src/types/alfredIntents.ts`
- `supabase/functions/alfred-chat/index.ts`

**Limpar referências em:**

- `src/pages/Index.tsx` — remover import e `<AlfredChat />`, adicionar novo componente
- `src/hooks/useInsuranceIntentParser.ts` — remover import do `questionDetector` (usar lógica inline)

### Passo 2 — Tabelas no Supabase

As tabelas `conversation_sessions` e `conversation_messages` já existem. Migração necessária:

- Adicionar coluna `wallet_address` (text, nullable) à tabela `conversation_sessions` (já tem `user_id`)
- Isso permite buscar sessões por wallet quando não há user autenticado

### Passo 3 — Adicionar secret GEMINI_API_KEY

Usar a tool `add_secret` para adicionar `GEMINI_API_KEY` com o valor fornecido pelo usuário. A edge function usará a API direta do Google em `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent`.

### Passo 4 — Edge Function `alfred-chat` (recriar do zero)

Nova edge function com:

- **Entrada**: `{ message, walletAddress, userId, conversationHistory, userProfile }`
- **Busca portfólio** do Supabase via service_role: staking_deposits, farming_deposits, rwa_investments, borrow_positions
- **System prompt** completo fornecido pelo usuário, com placeholders preenchidos dinamicamente
- **Chamada Gemini 1.5 Flash** diretamente via API do Google com streaming
- **Streaming SSE** para o cliente
- **Persistência** best-effort de mensagens nas tabelas existentes
- **Modo intent**: usa response_schema do Gemini para forçar JSON estruturado com classificação de intent
- **Modo chat**: streaming normal com system prompt completo

### Passo 5 — Novo `src/services/alfred/alfredService.ts`

Serviço simplificado:

- `streamAlfred()` — streaming SSE para chat
- `queryIntentEngine()` — chamada para modo intent (retorna JSON)
- `createSession()` / `loadSessionMessages()` — persistência

### Passo 6 — Novo `src/hooks/useAlfredChat.ts`

Hook com:

- Gerenciamento de mensagens, loading, sessão
- Boas-vindas personalizada com nome do usuário e resumo do portfólio
- Sugestões proativas (sem investimentos, SOL parado, rendimento acumulado)
- Streaming progressivo das respostas
- Detecção de JSON `confirmation_required` nas respostas do Gemini
- Abertura de modal de confirmação quando detectado
- Slot-filling via conversa multi-turno (delegado ao Gemini)
- Execução de operações após confirmação (chamando funções existentes)

### Passo 7 — Novo `src/components/alfred/AlfredChat.tsx`

Interface completa:

- Barra fixa no rodapé (fixed, bottom: 0, z-50)
- Estado colapsado: ícone 🐋 + input + botão enviar (60px)
- Estado expandido: header + área de mensagens (250px scroll) + chips + input
- Chips de sugestão quando não há mensagens do usuário
- Bolhas de mensagem (usuário à direita, Alfred à esquerda)
- Loading com 3 bolinhas animadas
- Renderização com `react-markdown`

### Passo 8 — Novo `src/components/alfred/AlfredConfirmationModal.tsx`

Modal de confirmação:

- Recebe dados do JSON `confirmation_required`
- Exibe resumo, valores em cripto e reais, taxa Whaile, avisos
- Botões "Confirmar" e "Cancelar"
- Ao confirmar: chama função correspondente (swap via Jupiter, staking, farming, etc.)
- Ao cancelar: fecha e volta ao chat

### Passo 9 — Integração com features existentes

No hook, ao confirmar operação:

- **Swap**: `useTradeActions().executeTrade()`
- **Staking**: `useWallet().createStakingPosition()`
- **Lending**: `useLending().createLendingPosition()`
- **Borrow**: abre diálogo de borrow existente
- **Farming/Liquidez/Renda Real**: chamadas existentes nos respectivos hooks

### Arquivos


| Ação     | Arquivo                                                                   |
| -------- | ------------------------------------------------------------------------- |
| Deletar  | Todos os 14 arquivos listados no Passo 1                                  |
| Migração | Adicionar `wallet_address` a `conversation_sessions`                      |
| Secret   | `GEMINI_API_KEY`                                                          |
| Criar    | `supabase/functions/alfred-chat/index.ts`                                 |
| Criar    | `src/services/alfred/alfredService.ts`                                    |
| Criar    | `src/hooks/useAlfredChat.ts`                                              |
| Criar    | `src/components/alfred/AlfredChat.tsx`                                    |
| Criar    | `src/components/alfred/AlfredConfirmationModal.tsx`                       |
| Editar   | `src/pages/Index.tsx` (trocar import)                                     |
| Editar   | `src/hooks/useInsuranceIntentParser.ts` (remover import questionDetector) |


### Detalhes técnicos

- **Modelo**: `gemini-1.5-flash` via API direta do Google
- **Endpoint**: `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent`
- **API Key**: `GEMINI_API_KEY` (AIzaSyATUbO3X5tGye528Udr2yjFVj4C4aYaMWk)
- **Streaming**: SSE via `streamGenerateContent` do Gemini (`?alt=sse`)
- **Intent mode**: usa `generationConfig.responseSchema` para forçar JSON estruturado
- **Persistência**: best-effort (falha não bloqueia)
- **Nenhuma outra tela ou componente é alterada**