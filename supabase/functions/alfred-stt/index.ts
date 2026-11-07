import { buildCorsHeaders } from "../_shared/cors.ts";
import { allowRate, clientKey } from "../_shared/guard.ts";
import { audioFormat } from "../_shared/audioFormat.ts";

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  if (!allowRate(clientKey(req, "voice"), 30, 60_000)) {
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

    const startedAt = Date.now();
    const format = audioFormat(file.type, file.name);
    console.info('[alfred-stt] transcription start', { mime: format.mime, extension: format.extension, bytes: file.size });
    const upstream = new FormData();
    upstream.append("model", "openai/gpt-4o-mini-transcribe");
    upstream.append("file", new File([file], `recording.${format.extension}`, { type: format.mime }));
    upstream.append("language", "pt");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: upstream,
    });

    console.info('[alfred-stt] transcription response', { status: res.status, durationMs: Date.now() - startedAt });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return new Response(JSON.stringify({ error: "Falha na transcrição", detail }), {
        status: res.status,
        headers: { ...cors, "Content-Type": "application/json" },
      });
    }

    const data = await res.json();
    console.info('[alfred-stt] transcription complete', { hasText: Boolean(data?.text?.trim()), durationMs: Date.now() - startedAt });
    return new Response(JSON.stringify({ text: data?.text ?? "" }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
