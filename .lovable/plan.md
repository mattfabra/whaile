# Claude como motor principal do Whaile (chat + WhatsApp)

## Objetivo
Trocar o "cérebro" do Whaile pelo Claude em tudo: operações, educação, análise de mercado e notícias, no chat do site e no WhatsApp. Nada muda para o usuário além da qualidade das respostas: mesmos botões, mesmas confirmações, mesmos comprovantes, mesmas operações.

## Estratégia (troca do motor, sem trocar o fluxo)
O site e o WhatsApp já conversam com um único ponto central do Whaile. Em vez de criar um caminho novo, vamos trocar somente a peça que "pensa" dentro desse ponto central. Tudo ao redor fica intacto:
- dados reais da carteira, cotações, notícias e APYs injetados na conversa
- personalidade ("o Whaile"), termos em PT-BR, regras de segurança
- formato das confirmações de operação (o mesmo pedido de confirmação que abre o modal hoje)
- links de confirmação do WhatsApp (15 min), comprovantes e alertas

## Rede de segurança
- Se o Claude falhar ou demorar demais para começar a responder, a mensagem cai automaticamente no motor atual, sem o usuário perceber.
- Toda resposta com operação passa pelo mesmo validador de hoje antes de chegar ao modal; se vier malformada, o Whaile pede para refazer em vez de montar algo errado.
- Um interruptor no servidor permite voltar ao motor antigo em segundos, sem publicar nada.

## O que muda no motor experimental
- O modo "Claude · teste" (prévia sem executar) deixa de fazer sentido e é removido, junto com o botão do frasco.
- A regra "nunca redirecionar produção para o Claude" é substituída pela nova decisão.

## Verificação antes de liberar
Roteiro no site e no WhatsApp, com respostas reais:
1. Pergunta educativa, resumo de mercado e notícias
2. Swap, staking, liquidez, Renda Real, Emprestar e resgate: conferir que o modal/link de confirmação abre com os mesmos valores de hoje (sem executar de fato)
3. Voz no site
4. Simular falha do Claude e confirmar que o motor antigo assume

---

## Detalhes técnicos
- `alfred-chat`: extrair a chamada ao Lovable Gateway para um adaptador `callLLM(stream)`. Implementação Anthropic Messages API (`ANTHROPIC_API_KEY` + `anthropic-workspace-id`), streaming SSE convertido para o protocolo atual `data: {token, fullText}` / `[DONE]`. System prompt e contexto reaproveitados sem mudanças; ação continua como JSON no texto (sem tool_use), preservando `tryParseConfirmation` no frontend e o parser do `whatsapp-webhook`.
- Modelo: `claude-sonnet-5` para qualidade em operações; mensagens de voz podem usar `claude-haiku-4-5` pela latência.
- Fallback: timeout de primeiro token (~8s) ou 429/5xx/529 da Anthropic → mesma requisição no gateway atual (`openai/gpt-6-astra`). Secret `ALFRED_ENGINE` (`claude` | `openai`) como kill-switch.
- Remover `alfred-claude-chat`, `claudeService.ts`, `aiEngine.ts`, toggle em `AlfredChatPanel` e a interceptação dryRun em `useAlfredChat`. Atualizar AGENTS.md e a memória do projeto.
- Fora do escopo (continuam como estão): morning-call, price-monitor, TTS/STT. Podem migrar depois se desejado.
