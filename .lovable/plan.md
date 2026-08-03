# Alfred em todas as páginas + consciência de página

## Objetivo
O Alfred deixa de existir só na Home. Em qualquer página da Whaile aparece uma bolha flutuante no canto inferior direito; ao clicar, abre um balão de chat (não ocupa a tela toda), minimizável de volta à bolha. É o mesmo chat da Home — mesma lógica, mesmas operações, mesmo histórico — apenas em outra posição. Além disso, o Alfred passa a saber em que página o usuário está e usa isso nas respostas.

## Comportamento definido
- Home: mantém o chat embutido atual e **não** mostra a bolha flutuante.
- Demais páginas: bolha no canto inferior direito.
- Mobile: painel ancorado ao canto, largura quase total com margem, altura limitada (~70% da tela), respeitando safe-area e a barra de navegação inferior; bolha acima dela.
- Desktop: painel de ~380px de largura e ~560px de altura, acima da bolha.
- Minimizar volta à bolha preservando as mensagens; fechar/reabrir não perde a conversa (já persistida no Supabase).
- Voz (microfone/ouvir), modais de confirmação, liquidez e execução de operações funcionam igual ao chat da Home.

## Implementação

1. **Extrair o chat para um componente compartilhado**
   - Novo `src/components/alfred/AlfredChatPanel.tsx` com todo o corpo hoje duplicado em `HomeAlfredChat.tsx` (mensagens, markdown, chips, input, mic, TTS, `useAlfredChat`, `useAlfredOperationExecutor`, `useAlfredModalExecution`, `AlfredConfirmationModal`, `AlfredLiquidityDialog`).
   - Props de apresentação: `variant: "inline" | "floating"`, `onMinimize?`, `className`.
   - `HomeAlfredChat.tsx` passa a renderizar `AlfredChatPanel variant="inline"`, mantendo o visual atual.
   - O componente antigo `src/components/alfred/AlfredChat.tsx` (versão duplicada e não usada em rotas) é removido para não haver duas implementações divergentes.

2. **Bolha flutuante global**
   - Novo `src/components/alfred/AlfredFloatingWidget.tsx`: botão circular fixo (`fixed bottom-4 right-4`, `z-50`, ícone/logo do Alfred) e, quando aberto, um card com cabeçalho (nome + botões minimizar e fechar) contendo `AlfredChatPanel variant="floating"`.
   - Renderizado uma única vez em `src/components/app/AppContent.tsx`, ao lado de `AlfredVoiceMode`.
   - Oculto quando `location.pathname === "/"` e nas rotas `/auth` e `/confirm`.
   - Continua ouvindo o evento `alfred:open` (usado pelos launchers existentes) para abrir já com uma mensagem.

3. **Consciência de página**
   - Novo `src/config/alfredPages.ts`: mapa rota → `{ nome, descrição curta do que dá pra fazer ali }` para as rotas reais (`/`, `/wallet`, `/earn`, `/lending`, `/comprar-tokens`, `/deposit`, `/settings`, `/education`, `/crypto/:symbol`, etc.), com resolução por correspondência de padrão e fallback genérico.
   - `useAlfredChat` passa a ler `useLocation()` e enviar `pageContext: { path, name, description }` no payload para a edge function (via `src/services/alfred/alfredService.ts`).
   - Em `supabase/functions/alfred-chat/index.ts`: ler `pageContext` do body e injetar no system prompt um bloco curto ("O usuário está agora na página X — ...; considere isso ao responder e evite mandar ele para onde já está"). Sem `pageContext` (ex.: WhatsApp), nada muda.

## Detalhes técnicos
- Nenhuma mudança em lógica de operações, execução on-chain, taxas ou persistência — apenas extração de UI, um novo contêiner flutuante e um campo extra no payload/prompt.
- Só uma instância de `useAlfredChat` fica montada por vez (Home embutido ou bolha), então não há risco de estado duplicado.
- Redeploy da edge function `alfred-chat` necessário para o `pageContext`.
