# Arquitetura da Whaile no WhatsApp

Objetivo: o número da Whaile no WhatsApp vira um canal completo — mesma inteligência, mesmas operações e mesmos dados do Alfred da plataforma —, com a assinatura sempre acontecendo fora do WhatsApp (link → Privy na Whaile).

## Princípio central: um cérebro, vários canais

Hoje o `alfred-chat` recebe o contexto rico (saldos, posições, rendimentos) só quando é chamado pelo site. Pelo WhatsApp ele responde "cego": sem histórico de conversa, sem carteira, sem posições. Essa é a maior lacuna e a raiz de qualquer diferença de comportamento entre os dois canais.

A correção é inverter a responsabilidade: quando o canal for WhatsApp, o próprio `alfred-chat` monta o snapshot do usuário no servidor (saldos on-chain via RPC + posições no banco), em vez de esperar o front enviar. Assim, qualquer canal novo (Telegram, SMS, voz) herda a mesma capacidade sem reescrever nada.

## Fases

### Fase 1 — Fundação do canal (fazer agora, enquanto o CNPJ/Cloud API não sai)

1. **Camada de provedor** (`_shared/whatsapp/provider.ts`): uma interface única `sendText`, `sendLink`, `downloadMedia`, `parseInbound`. Duas implementações: Z-API (hoje) e Meta Cloud API (depois). Trocar de provedor vira uma variável de ambiente — nenhuma regra de negócio muda.
2. **Idempotência e fila**: guardar `provider_message_id` para não processar a mesma mensagem duas vezes (Z-API e Meta reenviam em timeout) e responder o webhook em <5s, processando o Alfred em background.
3. **Memória de conversa**: reaproveitar `conversation_sessions` / `conversation_messages` com uma coluna `channel`. O WhatsApp passa a enviar as últimas 10 mensagens ao Alfred, igual ao site. Sem isso ele esquece o contexto a cada mensagem.
4. **Snapshot do usuário no servidor**: função `buildServerSnapshot(userId, wallet)` que monta saldos + posições, usada quando `channel !== "web"`.

### Fase 2 — Paridade de operações

5. **Todas as operações via link assinado**: o Alfred no WhatsApp gera uma `pending_operation` (já existe a tabela) para swap, liquidez, staking, renda real, empréstimo, resgate e envio de tokens — não só swap. Cada uma vira um link curto `whaile.com.br/confirmar/<id>`, válido por 15 minutos, uso único.
6. **Página de confirmação enxuta**: `ConfirmOperation` mostra o resumo da operação, o usuário assina no Privy e pronto. Se abrir expirado, oferece refazer.
7. **Recibo de volta no WhatsApp**: ao confirmar a transação on-chain, um webhook manda o recibo formatado ("Depósito de R$ 120 em SOL/USDC concluído") no WhatsApp. Fecha o ciclo sem o usuário precisar voltar.

### Fase 3 — Áudio e proatividade

8. **Áudio**: mensagem de voz → baixar mídia → `alfred-stt` → mesmo pipeline de texto. Resposta pode voltar em texto (padrão) ou áudio via `alfred-tts` se o usuário pedir "responde por áudio".
9. **Alertas de preço**: "me avisa se o SOL cair de R$ 700" cria um registro que o `price-monitor` (já existe) checa e dispara no WhatsApp. Comandos para listar e cancelar alertas.
10. **Notícias e resumos**: digest diário opcional (manhã) e resumo semanal da carteira, ambos com opt-in por mensagem ("quero notícias todo dia às 8h") e opt-out em uma palavra.

## O que eu acrescentaria (alto valor, baixo custo)

- **Extrato por comando**: "quanto eu tenho?", "como tá minha liquidez?", "meu rendimento do mês" — respostas de 3 linhas com números reais. É o uso mais frequente e o que mais fideliza.
- **Aportes recorrentes por conversa**: "todo dia 5 investe R$ 200 em dólar rendendo" → agenda que dispara um link de confirmação na data. Hábito, não impulso.
- **Alerta de saúde da posição**: aviso automático quando liquidez sai de faixa, garantia fica próxima de liquidação ou APY cai muito. Isso ninguém no varejo brasileiro faz.
- **Recibo compartilhável**: imagem/PDF do comprovante digital direto no chat — útil para imposto e para o usuário mostrar a alguém.
- **Modo "explica"**: qualquer termo respondido em 2 linhas em português simples, sem sair da conversa.
- **Onboarding assistido a partir de qualquer pergunta**: se um lead não cadastrado perguntar "como funciona?", o Alfred responde e só depois oferece o link de criação de carteira.

## O que evitar

- Assinar qualquer coisa dentro do WhatsApp (chave privada nunca entra no canal).
- Enviar valores/saldos antes de confirmar que o número está vinculado a um perfil verificado.
- Mensagens fora de janela sem template aprovado — na Cloud API isso derruba a qualidade do número.

## Notas técnicas

- Novas colunas: `conversation_sessions.channel`, `conversation_messages.provider_message_id` (único), tabela `price_alerts` (usuário, token, direção, alvo, status) e `scheduled_investments` para os aportes recorrentes — todas com RLS por `auth.uid()` e GRANTs.
- `whatsapp-webhook` fica fino: valida assinatura, dedupe, enfileira e responde 200. A lógica vai para `_shared/alfred/handleInbound.ts`, compartilhada com o `telegram-webhook`.
- `alfred-chat` ganha `channel: "whatsapp" | "telegram" | "web" | "voice"` e monta contexto/formatação conforme o canal.
- Rate limit por telefone (ex.: 20 mensagens/min) e log em `audit_log` para cada operação criada por canal externo.
- Migração Z-API → Meta Cloud API: só trocar a implementação do provedor e o endpoint do webhook; onboarding, sessões e operações continuam iguais.

## Sugestão de ordem de execução

Fase 1 inteira primeiro (é o que destrava tudo), depois 5–7, depois áudio e alertas. Fases 1 e 2 funcionam com Z-API, então nada fica bloqueado esperando o CNPJ.
