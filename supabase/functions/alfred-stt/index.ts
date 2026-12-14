import { allowRate, clientKey, resolveCaller } from "../_shared/guard.ts";
import { audioFormat } from "../_shared/audioFormat.ts";
import { transcribeAudioFile } from "../_shared/transcribeAudio.ts";

/** Public STT endpoint: allow any app origin (PWA / Safari / Capacitor / previews). */
const cors: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  // Voz usa APIs pagas: limite por usuário logado; sem sessão, limite menor por IP.
  const caller = await resolveCaller(req);
  const voiceKey = caller.kind === "user" ? `user:${caller.userId}:voice` : clientKey(req, "voice");
  const voiceLimit = caller.kind === "anonymous" ? 10 : 30;
  if (caller.kind !== "internal" && !allowRate(voiceKey, voiceLimit, 60_000)) {
    return new Response(JSON.stringify({ error: "Muitas requisições. Aguarde um instante." }), {
      status: 429,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  try {
    if (!Deno.env.get("LOVABLE_API_KEY") && !Deno.env.get("OPENAI_API_KEY")) {
      return new Response(JSON.stringify({ error: "STT não configurado" }), {
        status: 500,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return new Response(JSON.stringify({ error: "Arquivo de áudio ausente" }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }
    if (file.size < 2048) {
      return new Response(JSON.stringify({ error: "Áudio muito curto. Grave novamente." }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }
    if (file.size > 20 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: "Áudio muito longo." }), {
        status: 400,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const format = audioFormat(file.type, file.name);
    console.info("[alfred-stt] transcription start", {
      mime: format.mime,
      extension: format.extension,
      bytes: file.size,
    });

    const result = await transcribeAudioFile(file, file.name || `recording.${format.extension}`, file.type);
    if (!result.ok) {
      return new Response(
        JSON.stringify({
          error: result.error,
          detail: result.detail,
          needsCredits: result.needsCredits === true,
        }),
        {
          status: result.status >= 400 && result.status < 600 ? result.status : 502,
          headers: { ...cors, "Content-Type": "application/json" },
        },
      );
    }

    console.info("[alfred-stt] transcription complete", {
      provider: result.provider,
      hasText: Boolean(result.text.trim()),
    });
    return new Response(JSON.stringify({ text: result.text }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
