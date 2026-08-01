## O que descobri na pesquisa

A OpenAI documenta duas arquiteturas de voz (`developers.openai.com/api/docs/guides/voice-agents`):

1. **Speech-to-speech (Realtime API, WebRTC)** — o que o app do ChatGPT usa. Áudio entra e sai direto do modelo, com barge-in (você interrompe falando), turn-taking com VAD do servidor e primeiro áudio em ~300–500ms. Exige a Realtime API da OpenAI com chave própria + sessão efêmera; **o Lovable AI Gateway hoje só expõe `/audio/speech` e `/audio/transcriptions`**, então esse caminho só é possível com uma conta OpenAI direta.
2. **Chained voice pipeline** — STT → LLM texto → TTS. É o que a Whaile usa. Pode ficar *muito* perto do ChatGPT em sensação, desde que o pipeline seja **streamado ponta a ponta**. Hoje o nosso não é — e é aí que está toda a lentidão.

## Diagnóstico do que está lento/robótico hoje

Lendo `useAlfredConversation.ts`, `AlfredVoiceMode.tsx` e `alfred-tts/index.ts`:

- **Espera a resposta inteira antes de falar.** `AlfredVoiceMode` só chama `speak()` quando `last.isStreaming === false`. Ou seja: o Alfred termina de *escrever* a resposta toda (2–5s) e só então começa a gerar áudio. Essa é a maior fonte de atraso.
- **TTS não é streamado.** A edge function faz `await res.arrayBuffer()` e devolve o mp3 completo. O conhecimento da própria Lovable recomenda `stream_format: "sse"` + `response_format: "pcm"` para tocar enquanto gera. Somando: espera texto completo + espera áudio completo.
- **Áudio picotado.** O texto é quebrado em blocos de 170 chars, cada um vira um `new Audio()` tocado em sequência → micro-pausas entre blocos e entonação reiniciando a cada trecho. Isso é boa parte do "som robótico".
- **`humanizeForSpeech` está atrapalhando.** Converter "R$ 1.234,56" para "mil duzentos e trinta e quatro reais..." em código força uma leitura mecânica; o `gpt-4o-mini-tts` já lê números e datas naturalmente em PT-BR e com prosódia melhor do que texto pré-mastigado. Também troca travessões por vírgulas, o que quebra o ritmo.
- **`speed: 1.15`** acelera o sinal — deixa mais rápido e mais artificial ao mesmo tempo. Ritmo se pede via `instructions`, não via `speed`.
- **Texto de chat sendo falado.** A resposta é markdown com bullets, "APY", emojis — feita para os olhos. Falada, soa como leitura de relatório.
- **VAD**: 500ms de calibração + 1200ms de silêncio antes de encerrar o turno. O ChatGPT usa ~500–700ms.

## Plano

### 1. Falar enquanto o Alfred ainda escreve (maior ganho)
Trocar o efeito de `AlfredVoiceMode` que espera `!isStreaming` por um consumidor incremental: conforme o texto streama, ao fechar a **primeira frase** (`.`, `?`, `!`, `\n`), já dispara o TTS dela; as próximas frases entram numa fila que vai sendo gerada em paralelo e tocada em ordem. Isso tira 2–4s do tempo até a primeira palavra.

### 2. TTS streamado por SSE + fila de áudio contínua
- Edge function `alfred-tts`: aceitar `stream: true`, chamar o gateway com `stream_format: "sse"` e `response_format: "pcm"`, e repassar `response.body` sem bufferizar.
- Cliente: novo player que decodifica os chunks PCM (24kHz mono) e agenda num único `AudioContext`, encadeando os buffers no mesmo playhead — som contínuo, sem gaps entre frases, e começa a tocar no primeiro chunk.
- Manter o modo mp3 atual para o botão "Ouvir" das mensagens do chat (ali não há pressa).

### 3. Voz mais humana
- Remover `humanizeForSpeech` do caminho de voz (manter só a limpeza de markdown/emoji), deixando o modelo ler números, R$/US$, % e datas.
- `speed` de volta para 1.0 e o ritmo pedido nas `instructions`: fala de concierge brasileiro, ritmo ágil de conversa, pausas curtas entre ideias, sem tom de locutor.
- Avaliar as vozes masculinas disponíveis (`onyx`, `ash`, `verse`) num teste A/B rápido — `ash`/`verse` costumam soar menos "narrador" que `onyx`.

### 4. Alfred fala em modo voz diferente de como escreve
Passar uma flag `voiceMode` na chamada do `alfred-chat` e, quando ativa, acrescentar ao system prompt: respostas curtas (1–3 frases), sem markdown, sem bullets, sem emoji, números arredondados ao falar ("uns cinco reais e dez"), oferecer detalhe em vez de despejar lista. As regras jurídicas e o catálogo fechado continuam valendo iguais.

### 5. Turn-taking mais rápido e barge-in
- Silêncio para encerrar o turno: 1200ms → 700ms; calibração 500ms → 300ms (reaproveitando o piso de ruído do turno anterior em vez de recalibrar do zero).
- **Barge-in**: manter o microfone aberto enquanto o Alfred fala; se detectar fala do usuário acima do limiar por alguns frames, cortar o áudio imediatamente e abrir o turno — igual ao ChatGPT. Com `echoCancellation` já ativo, a própria voz do Alfred não dispara o gatilho; adiciono uma margem extra de limiar durante a fala como proteção.

### Detalhes técnicos
- Arquivos: `src/hooks/useAlfredConversation.ts` (reescrita do loop: fila de fala, player PCM, barge-in, VAD), novo `src/lib/voice/pcmPlayer.ts`, `src/components/alfred/AlfredVoiceMode.tsx` (consumo incremental do stream), `supabase/functions/alfred-tts/index.ts` (SSE passthrough + instructions), `supabase/functions/alfred-chat/index.ts` (bloco de prompt para `voiceMode`).
- Sem mudanças em execução de operações, modais ou lógica financeira — o fluxo de confirmação continua idêntico.
- Latência esperada: fim da fala do usuário → primeira palavra do Alfred em ~1,2–1,8s (hoje ~4–7s).

### Fora deste plano
Speech-to-speech real (Realtime API/WebRTC) — só faz sentido se você quiser usar uma chave OpenAI própria; posso planejar como fase 2 depois.
