# Deixar a voz conversacional do Alfred mais humana

## Por que hoje soa robótico

Três causas, confirmadas no código atual:

1. **Arquitetura diferente da do ChatGPT.** O modo de voz do ChatGPT usa um modelo *fala-para-fala* em tempo real: o mesmo modelo ouve o áudio e gera a voz, então ele carrega emoção, hesitação e ritmo do que ouviu. O Alfred usa um pipeline encadeado (ouvir → texto → escrever texto → ler o texto em voz alta). Ler texto em voz alta sempre soa mais "locutor" do que conversa. A infraestrutura de IA disponível hoje na plataforma oferece só modelos de texto-para-fala, não fala-para-fala em tempo real — dá para chegar bem mais perto, mas não é o mesmo motor.

2. **A fala é sintetizada frase por frase, em chamadas separadas.** `useAlfredConversation` enfileira cada frase pronta e faz uma requisição de áudio por frase. Cada frase nasce sem saber o que veio antes: a entonação reinicia do zero, cai a curva de fim de frase e aparecem micro-pausas nas emendas. É a maior causa isolada do efeito "robô".

3. **O texto que chega ao TTS não é texto falado.** O prompt de voz manda escrever números por extenso ("seis vírgula oito por cento"), o que empobrece a prosódia — o modelo lê melhor "6,8%" sozinho. E as instruções de voz atuais descrevem timbre, mas não pedem naturalidade conversacional (respiração, ênfase, variação).

## O que fazer

### 1. Costurar a prosódia entre as frases (maior ganho)
- Sintetizar em blocos maiores: acumular frases até ~2 frases ou ~200 caracteres antes de mandar para o TTS, em vez de disparar a cada frase curta.
- Enviar contexto de emenda em cada chamada: incluir a última frase já falada e a próxima prevista para o modelo manter a curva de entonação (encadeamento de requisições).
- Cortar o silêncio nas emendas: aparar o silêncio inicial/final de cada bloco PCM antes de agendar no player, para o áudio soar contínuo.

### 2. Reescrever as instruções de voz
- Instruções mais curtas e direcionadas a naturalidade: tom de conversa por telefone, respiração audível, ênfase em palavras-chave, variação de ritmo, sem tom de locutor.
- Testar `speed` levemente acima de 1,0 (fala lenta demais é o que mais soa artificial) e comparar as vozes masculinas disponíveis, mantendo a que passar mais "gente boa e respeitosa".

### 3. Ajustar o prompt de voz do Alfred
- Remover a regra de escrever números por extenso; deixar "R$ 5,30" e "6,8%" para o modelo de voz ler.
- Pedir frases curtas com pontuação de fala (reticências, vírgulas de respiro) e um marcador natural ocasional, sem exagero.
- Manter o limite de 2–3 frases: resposta curta soa muito mais conversa do que parágrafo lido.

### 4. Comparar modelos de voz
Gerar as mesmas 3 respostas típicas do Alfred em `openai/gpt-4o-mini-tts` e nos modelos Gemini TTS disponíveis, e adotar o que soar mais humano em português do Brasil.

## Detalhes técnicos

- `src/hooks/useAlfredConversation.ts`: agrupamento de frases (`enqueueSpeech`/`drainQueue`), contexto de emenda entre requisições.
- `src/components/alfred/AlfredVoiceMode.tsx`: `lastSentenceBoundary` passa a cortar em blocos maiores.
- `src/lib/voice/pcmPlayer.ts`: aparo de silêncio nas bordas de cada bloco.
- `supabase/functions/alfred-tts/index.ts`: novas `INSTRUCTIONS`, `speed`, passagem de contexto anterior/seguinte, eventual troca de modelo.
- `supabase/functions/alfred-chat/index.ts`: bloco `CANAL: CONVERSA POR VOZ` reescrito.

## Limite honesto

Mesmo com tudo isso, um pipeline texto→voz não iguala o modo de voz do ChatGPT, que é fala-para-fala nativo. A meta realista é sair de "leitura de texto" para "conversa fluida ao telefone".
