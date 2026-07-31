import { buildCorsHeaders } from "../_shared/cors.ts";

// Voz do Alfred: masculina, grave e acolhedora — respeito + simpatia.
const VOICE = "onyx";
const INSTRUCTIONS =
  "Fale em português do Brasil, com voz masculina calma, grave e acolhedora. " +
  "Tom de concierge de investimentos: respeitoso, confiante e simpático, nunca robótico ou apressado. " +
  "Leia valores em reais de forma natural.";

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

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY ausente" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const text = cleanForSpeech(String(body?.text ?? ""));
    if (!text) {
      return new Response(JSON.stringify({ error: "Texto ausente" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const chunks = chunkText(text.slice(0, 6000));
    const parts: Uint8Array[] = [];

    for (const chunk of chunks) {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "openai/gpt-4o-mini-tts",
          input: chunk,
          voice: VOICE,
          instructions: INSTRUCTIONS,
          response_format: "mp3",
          speed: Math.min(1.6, Math.max(0.7, Number(body?.speed) || 1.15)),
        }),
      });

      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        return new Response(JSON.stringify({ error: "Falha ao gerar áudio", detail }), {
          status: res.status,
          headers: { ...cors, "Content-Type": "application/json" },
        });
      }

      parts.push(new Uint8Array(await res.arrayBuffer()));
    }

    const total = parts.reduce((sum, p) => sum + p.length, 0);
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const p of parts) {
      merged.set(p, offset);
      offset += p.length;
    }

    return new Response(merged, {
      headers: { ...cors, "Content-Type": "audio/mpeg" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
