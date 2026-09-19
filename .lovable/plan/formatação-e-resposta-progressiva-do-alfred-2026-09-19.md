# Formatação e resposta progressiva do Alfred

## Resultado esperado

- Mostrar a resposta do Alfred já formatada enquanto ela é escrita, sem depender de recarregar a página.
- Adotar como padrão listas com `•`, uma linha em branco entre tópicos, uma conclusão curta iniciada por `💬 Em resumo` e uma pergunta final quando fizer sentido.
- Manter o mesmo padrão no site e no WhatsApp.
- Aplicar no site o efeito de entrada progressiva do código Response Stream enviado, preservando o texto recebido em tempo real.

## Implementação

1. Normalizar quebras de linha e marcadores durante o streaming, sem alterar blocos JSON usados nas confirmações de operações.
2. Instalar e compor os elementos oficiais de chat necessários, usando o renderizador de mensagem compatível com markdown parcial.
3. Adaptar o Response Stream enviado para animar apenas os novos trechos recebidos, sem reiniciar a mensagem a cada token e sem atrasar a resposta real.
4. Ajustar o visual da mensagem do Alfred para manter parágrafos e tópicos espaçados desde o primeiro trecho.
5. Reforçar no Alfred o formato principal para respostas informativas, tanto no site quanto no WhatsApp; respostas simples e operações continuam curtas.
6. Normalizar o texto final do WhatsApp antes do envio, preservando links, valores e confirmações.

## Voz conversacional

O modo atual já recebe texto em tempo real e começa a sintetizar antes do fim, mas ainda é um encadeamento de reconhecimento de voz, texto e TTS. Ele pode falar por blocos curtos conforme as palavras chegam, porém não alcança exatamente a naturalidade e a baixa latência do modo fala-para-fala nativo do ChatGPT ou Claude. Nesta etapa, manteremos a voz estável e sem regressões; uma migração real para fala-para-fala exigirá suporte de áudio bidirecional em tempo real na infraestrutura.

## Validação

- Testar uma resposta de mercado durante a geração e depois de concluída, confirmando que a aparência não muda após recarregar.
- Testar a mesma pergunta pelo WhatsApp e conferir tópicos, espaçamento, resumo e pergunta final.
- Verificar mensagens simples, erros e confirmações para garantir que nenhuma operação financeira foi alterada.
- Executar as verificações completas do projeto e publicar a função do Alfred.