import { buildCorsHeaders } from "../_shared/cors.ts";
import { allowRate, clientKey, resolveCaller } from "../_shared/guard.ts";

// Voz do Whaile: masculina, grave e acolhedora — respeito + simpatia.
const VOICE = Deno.env.get("ALFRED_TTS_VOICE") || "ash";

/** Instruções para o botão "Ouvir" (leitura de uma resposta escrita). */
const INSTRUCTIONS =
  "Você é a Whaile, co-piloto financeiro brasileira, falando português do Brasil. " +
  "Voz masculina, grave e acolhedora, como um amigo experiente explicando algo por telefone. " +
  "Ritmo ágil de conversa real, com pausas curtas e naturais entre as ideias e variação de " +
  "entonação como quem conversa, nunca como quem lê um texto em voz alta. " +
  "Leia números, valores e datas do jeito que uma pessoa falaria, sem soletrar pontuação.";

/**
 * Instruções do modo conversa. Aqui o objetivo não é locução: é soar como
 * alguém falando com você. Pedimos respiração, ênfase e variação de ritmo, e
 * damos o contexto das frases vizinhas para a entonação não reiniciar a cada
 * bloco de áudio.
 */
function conversationInstructions(previousText: string, nextText: string): string {
  let base =
    "Você é a Whaile, uma co-piloto financeira brasileira conversando por telefone com um amigo, " +
    "em português do Brasil. Voz masculina, grave, calorosa e confiante.\n" +
    "NÃO leia um texto: converse. Fale de forma espontânea, com respiração audível, " +
    "pequenas hesitações naturais, ênfase nas palavras que importam e variação real de ritmo e altura — " +
    "acelere no que é simples, desacelere no que é importante.\n" +
    "Sorria com a voz quando a notícia é boa e fique mais sério e calmo quando fala de risco ou perda.\n" +
    "Nada de tom de locutor, âncora de jornal ou atendimento automático. Sem ênfase artificial em cada palavra.\n" +
    "Leia números, valores em reais e dólares, porcentagens e datas do jeito que uma pessoa fala, " +
    "sem soletrar pontuação (nada de 'ponto', 'vírgula', 'barra', 'cifrão').";

  if (previousText) {
    base +=
      "\nEste trecho é a CONTINUAÇÃO direta do que você acabou de dizer: \"" +
      previousText.slice(-220) +
      "\". Continue exatamente na mesma emoção, altura e ritmo — não recomece com tom de início de fala.";
  }
  if (nextText) {
    base +=
      "\nLogo depois você ainda vai dizer: \"" +
      nextText.slice(0, 160) +
      "\". Não encerre com entonação final de despedida; deixe a frase abrindo para o que vem.";
  }
  return base;
}



// Divide o texto em blocos seguros para o modelo de TTS.
function chunkText(text: string, maxWords = 350): string[] {
  const wordCount = (s: string) => (s.match(/\S+/g) ?? []).length;
  const sentences = text.match(/[^.!?\n]+[.!?\n]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  const flush = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };
  for (const sentence of sentences) {
    if (wordCount(sentence) > maxWords) {
      flush();
      const words = sentence.match(/\S+/g) ?? [];
      for (let i = 0; i < words.length; i += maxWords) {
        chunks.push(words.slice(i, i + maxWords).join(" "));
      }
      continue;
    }
    if (current && wordCount(current) + wordCount(sentence) > maxWords) flush();
    current += sentence;
  }
  flush();
  return chunks;
}

/* ------------------------------------------------------------------ */
/* Leitura humana de números, valores e datas                          */
/* ------------------------------------------------------------------ */

const UNI = [
  "zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove",
  "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete",
  "dezoito", "dezenove",
];
const DEZ = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CEM = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function under1000(n: number): string {
  if (n === 100) return "cem";
  const c = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (c) parts.push(CEM[c]);
  if (r) {
    if (r < 20) parts.push(UNI[r]);
    else {
      const d = Math.floor(r / 10);
      const u = r % 10;
      parts.push(u ? `${DEZ[d]} e ${UNI[u]}` : DEZ[d]);
    }
  }
  return parts.join(" e ") || "zero";
}

function intToWords(n: number): string {
  if (n === 0) return "zero";
  if (n < 0) return `menos ${intToWords(-n)}`;
  if (n >= 1_000_000_000) return String(n); // fora do escopo, deixa como está
  const parts: string[] = [];
  const mi = Math.floor(n / 1_000_000);
  const mil = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  if (mi) parts.push(mi === 1 ? "um milhão" : `${under1000(mi)} milhões`);
  if (mil) parts.push(mil === 1 ? "mil" : `${under1000(mil)} mil`);
  if (resto) parts.push(under1000(resto));
  if (parts.length <= 1) return parts[0] ?? "zero";
  return parts.slice(0, -1).join(", ") + " e " + parts[parts.length - 1];
}

function decimalsToWords(dec: string): string {
  // Lê casas decimais dígito a dígito quando são muitas (ex.: 0,0034 → "zero zero três quatro")
  if (dec.length <= 2) return intToWords(Number(dec));
  return dec.split("").map((d) => UNI[Number(d)]).join(" ");
}

function moneyToWords(value: string, currency: "BRL" | "USD"): string {
  const clean = value.replace(/\./g, "").replace(",", ".");
  const num = Number(clean);
  if (!isFinite(num)) return value;
  const negative = num < 0;
  const abs = Math.abs(num);
  const inteiro = Math.floor(abs);
  const centsRaw = clean.includes(".") ? clean.split(".")[1].replace(/0+$/, "") : "";
  const unit = currency === "BRL" ? ["real", "reais"] : ["dólar", "dólares"];
  const centUnit = currency === "BRL" ? ["centavo", "centavos"] : ["centavo", "centavos"];

  const parts: string[] = [];
  if (inteiro > 0 || !centsRaw) {
    parts.push(`${intToWords(inteiro)} ${inteiro === 1 ? unit[0] : unit[1]}`);
  }
  if (centsRaw) {
    if (centsRaw.length <= 2) {
      const cents = Number(centsRaw.padEnd(2, "0"));
      if (cents > 0) parts.push(`${intToWords(cents)} ${cents === 1 ? centUnit[0] : centUnit[1]}`);
    } else {
      // valores muito pequenos: fala o número por extenso mesmo
      parts.length = 0;
      parts.push(
        `${intToWords(inteiro)} vírgula ${decimalsToWords(centsRaw)} ${inteiro === 1 ? unit[0] : unit[1]}`
      );
    }
  }
  const text = parts.join(" e ") || `zero ${unit[1]}`;
  return negative ? `menos ${text}` : text;
}

function plainNumberToWords(value: string): string {
  const clean = value.replace(/\./g, "").replace(",", ".");
  const num = Number(clean);
  if (!isFinite(num)) return value;
  const negative = num < 0;
  const abs = Math.abs(num);
  const inteiro = Math.floor(abs);
  const dec = clean.includes(".") ? clean.split(".")[1].replace(/0+$/, "") : "";
  let text = intToWords(inteiro);
  if (dec) text += ` vírgula ${decimalsToWords(dec)}`;
  return negative ? `menos ${text}` : text;
}

/** Reescreve o texto para soar como conversa (sem ler símbolos). */
function humanizeForSpeech(raw: string): string {
  let t = raw;

  // Datas dd/mm/aaaa e dd/mm
  t = t.replace(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g, (_m, d, m, y) => {
    const dia = Number(d);
    const mes = MESES[Number(m) - 1] ?? m;
    const diaTxt = dia === 1 ? "primeiro" : intToWords(dia);
    const ano = y ? ` de ${intToWords(Number(y.length === 2 ? `20${y}` : y))}` : "";
    return `${diaTxt} de ${mes}${ano}`;
  });

  // Horas 14:30
  t = t.replace(/\b(\d{1,2}):(\d{2})\b/g, (_m, h, mi) =>
    Number(mi) === 0 ? `${intToWords(Number(h))} horas` : `${intToWords(Number(h))} e ${intToWords(Number(mi))}`
  );

  // Valores em reais e dólares
  t = t.replace(/R\$\s*(-?[\d.]+(?:,\d+)?)/gi, (_m, v) => moneyToWords(v, "BRL"));
  t = t.replace(/(?:US\$|USD|\$)\s*(-?[\d.]+(?:,\d+)?)/gi, (_m, v) => moneyToWords(v, "USD"));

  // Porcentagens
  t = t.replace(/(-?[\d.]+(?:,\d+)?)\s*%/g, (_m, v) => `${plainNumberToWords(v)} por cento`);

  // Números soltos com decimais ou milhar
  t = t.replace(/(?<![\w/])(-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+,\d+)(?![\w/])/g, (m) => plainNumberToWords(m));

  // Símbolos que soariam robóticos
  t = t
    .replace(/~/g, "aproximadamente ")
    .replace(/\bAPY\b/gi, "A P Y")
    .replace(/\s*\|\s*/g, ", ")
    .replace(/\s*[-–—]\s+/g, ", ")
    .replace(/\s{2,}/g, " ")
    .trim();

  return t;
}

// Remove marcações de markdown/emoji para a leitura soar natural.
function cleanForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/[*_#>]/g, " ")
    .replace(/•/g, ". ")
    .replace(/\[(.*?)\]\((.*?)\)/g, "$1")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Lê um stream SSE de áudio e devolve todo o PCM concatenado. */
async function collectPcmFromSse(body: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  const parts: Uint8Array[] = [];
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const payload = JSON.parse(data);
        if (payload?.type === "speech.audio.delta" && payload.audio) {
          const bin = atob(payload.audio);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          parts.push(bytes);
        }
      } catch {
        // ignora eventos fora do formato esperado
      }
    }
  }
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    merged.set(p, offset);
    offset += p.length;
  }
  return merged;
}

/** Envelopa PCM 16-bit mono em um arquivo WAV tocável pelo <audio>. */
function wrapPcmAsWav(pcm: Uint8Array, sampleRate: number): Uint8Array {
  const out = new Uint8Array(44 + pcm.length);
  const view = new DataView(out.buffer);
  const ascii = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + pcm.length, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, pcm.length, true);
  out.set(pcm, 44);
  return out;
}

Deno.serve(async (req) => {

  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  // Voz usa APIs pagas: limite por usuário logado; sem sessão, limite menor por IP.
  const caller = await resolveCaller(req);
  const voiceKey = caller.kind === "user" ? `user:${caller.userId}:voice` : clientKey(req, "voice");
  const voiceLimit = caller.kind === "anonymous" ? 20 : 60;
  if (caller.kind !== "internal" && !allowRate(voiceKey, voiceLimit, 60_000)) {
    return new Response(JSON.stringify({ error: "Muitas requisições. Aguarde um instante." }), {
      status: 429,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY ausente" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const wantsStream = body?.stream === true;
    // A conversão de números por extenso deixa a leitura mecânica; o modelo lê
    // R$, %, e datas melhor sozinho. Só usamos quando explicitamente pedido.
    const cleaned = cleanForSpeech(String(body?.text ?? ""));
    const text = body?.humanize === true ? humanizeForSpeech(cleaned) : cleaned;
    if (!text) {
      return new Response(JSON.stringify({ error: "Texto ausente" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    // Fala levemente acima do neutro: cadência lenta é o que mais soa artificial.
    const speed = Math.min(1.6, Math.max(0.7, Number(body?.speed) || (wantsStream ? 1.06 : 1.1)));

    /* ---------------- Modo conversa: streaming SSE (PCM) ---------------- */
    if (wantsStream) {
      const previousText = cleanForSpeech(String(body?.previousText ?? ""));
      const nextText = cleanForSpeech(String(body?.nextText ?? ""));
      // Motor de voz do modo conversa: "gemini" (padrão, novo teste) ou "openai".
      const engine = String(body?.engine ?? Deno.env.get("ALFRED_TTS_ENGINE") ?? "gemini").toLowerCase();

      let payload: Record<string, unknown>;
      if (engine === "gemini") {
        // Gemini-TTS usa o formato do Google: a direção de estilo vai no próprio texto.
        const geminiVoice = Deno.env.get("ALFRED_TTS_GEMINI_VOICE") || "Charon";
        const direction =
          "Fale em português do Brasil como um concierge de investimentos conversando por telefone " +
          "com um amigo: voz masculina grave, calorosa e confiante, ritmo natural de conversa, " +
          "com respiração, ênfase no que importa e nenhum tom de locutor" +
          (previousText ? ", continuando na mesma emoção do que acabou de dizer" : "") +
          (nextText ? ", sem entonação de encerramento porque a fala continua" : "") +
          ". Diga apenas: ";
        payload = {
          model: "google/gemini-2.5-flash-tts",
          stream_format: "sse",
          contents: [{ role: "user", parts: [{ text: direction + text.slice(0, 2000) }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: geminiVoice } },
            },
          },
        };
      } else {
        payload = {
          model: "openai/gpt-4o-mini-tts",
          input: text.slice(0, 2000),
          voice: VOICE,
          instructions: conversationInstructions(previousText, nextText),
          stream_format: "sse",
          response_format: "pcm",
          speed,
        };
      }

      const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });


      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        return new Response(JSON.stringify({ error: "Falha ao gerar áudio", detail }), {
          status: res.status,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }

      // Passthrough sem buffer — o cliente toca já no primeiro chunk.
      return new Response(res.body, {
        headers: {
          ...cors,
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          "X-Accel-Buffering": "no",
        },
      });
    }

    /* ------- Modo arquivo: WAV completo (botão "Ouvir", Gemini TTS) ------ */
    const geminiVoice = Deno.env.get("ALFRED_TTS_GEMINI_VOICE") || "Charon";
    const chunks = chunkText(text.slice(0, 6000));
    const parts: Uint8Array[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const direction =
        "Fale em português do Brasil como um concierge de investimentos conversando por telefone " +
        "com um amigo: voz masculina grave, calorosa e confiante, ritmo natural de conversa, " +
        "com respiração, ênfase no que importa e nenhum tom de locutor" +
        (i > 0 ? ", continuando na mesma emoção do trecho anterior" : "") +
        (i < chunks.length - 1 ? ", sem entonação de encerramento porque a fala continua" : "") +
        ". Diga apenas: ";

      const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-tts",
          stream_format: "sse",
          contents: [{ role: "user", parts: [{ text: direction + chunk }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: geminiVoice } },
            },
          },
        }),
      });

      if (!res.ok || !res.body) {
        const detail = await res.text().catch(() => "");
        return new Response(JSON.stringify({ error: "Falha ao gerar áudio", detail }), {
          status: res.ok ? 502 : res.status,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }

      parts.push(await collectPcmFromSse(res.body));
    }

    const total = parts.reduce((sum, p) => sum + p.length, 0);
    const pcm = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
      pcm.set(p, offset);
      offset += p.length;
    }

    return new Response(wrapPcmAsWav(pcm, 24000), {
      headers: { ...cors, "Content-Type": "audio/wav" },
    });

  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});

