import { audioFormat } from "./audioFormat.ts";

export type TranscriptionResult =
  | { ok: true; text: string; provider: "lovable" | "openai" }
  | { ok: false; status: number; error: string; detail?: string; needsCredits?: boolean };

async function postTranscription(
  url: string,
  apiKey: string,
  file: File,
  model: string,
  language = "pt",
): Promise<{ status: number; text: string; body: string }> {
  const form = new FormData();
  form.append("model", model);
  form.append("file", file);
  form.append("language", language);
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  const body = await res.text().catch(() => "");
  let text = "";
  try {
    text = String(JSON.parse(body)?.text ?? "").trim();
  } catch {
    text = "";
  }
  return { status: res.status, text, body };
}

function looksLikeCredits(status: number, body: string): boolean {
  return status === 402 || /not enough credits|payment_required|insufficient_quota/i.test(body);
}

/**
 * Prefer Lovable gateway; if credits are exhausted or the call fails, fall back
 * to OpenAI Whisper when OPENAI_API_KEY is configured.
 */
export async function transcribeAudioFile(
  file: Blob,
  filename: string,
  mimeHint: string,
): Promise<TranscriptionResult> {
  const format = audioFormat(mimeHint || (file as File).type || "", filename);
  const uploadName = `recording.${format.extension === "mp4" ? "m4a" : format.extension}`;
  const uploadMime = format.extension === "mp4" || format.mime === "audio/mp4" ? "audio/mp4" : format.mime;
  const prepared = new File([file], uploadName, { type: uploadMime });

  const lovableKey = Deno.env.get("LOVABLE_API_KEY") || "";
  // Only use a real OpenAI secret; misconfigured HF/other tokens must not mask Lovable 402s.
  const rawOpenAi = Deno.env.get("OPENAI_API_KEY") || "";
  const openaiKey = rawOpenAi.startsWith("sk-") ? rawOpenAi : "";
  if (rawOpenAi && !openaiKey) {
    console.warn("[transcribe] OPENAI_API_KEY present but not an OpenAI sk- key; skipping fallback");
  }

  if (lovableKey) {
    const startedAt = Date.now();
    console.info("[transcribe] lovable start", {
      mime: uploadMime,
      extension: uploadName.split(".").pop(),
      bytes: prepared.size,
    });
    const lovable = await postTranscription(
      "https://ai.gateway.lovable.dev/v1/audio/transcriptions",
      lovableKey,
      prepared,
      "openai/gpt-4o-mini-transcribe",
    );
    console.info("[transcribe] lovable response", {
      status: lovable.status,
      durationMs: Date.now() - startedAt,
    });
    if (lovable.status >= 200 && lovable.status < 300) {
      return { ok: true, text: lovable.text, provider: "lovable" };
    }
    const credits = looksLikeCredits(lovable.status, lovable.body);
    if (!credits || !openaiKey) {
      return {
        ok: false,
        status: lovable.status,
        error: credits ? "Créditos de voz esgotados na Lovable AI" : "Falha na transcrição",
        detail: lovable.body.slice(0, 500),
        needsCredits: credits,
      };
    }
    console.warn("[transcribe] lovable credits exhausted, trying openai fallback");
  } else if (!openaiKey) {
    return { ok: false, status: 500, error: "Nenhuma chave de STT configurada (LOVABLE_API_KEY / OPENAI_API_KEY)" };
  }

  if (!openaiKey) {
    return { ok: false, status: 402, error: "Créditos de voz esgotados na Lovable AI", needsCredits: true };
  }

  const startedAt = Date.now();
  console.info("[transcribe] openai start", {
    mime: uploadMime,
    extension: uploadName.split(".").pop(),
    bytes: prepared.size,
  });
  const openai = await postTranscription(
    "https://api.openai.com/v1/audio/transcriptions",
    openaiKey,
    prepared,
    "whisper-1",
  );
  console.info("[transcribe] openai response", {
    status: openai.status,
    durationMs: Date.now() - startedAt,
  });
  if (openai.status >= 200 && openai.status < 300) {
    return { ok: true, text: openai.text, provider: "openai" };
  }
  return {
    ok: false,
    status: openai.status,
    error: "Falha na transcrição",
    detail: openai.body.slice(0, 500),
    needsCredits: looksLikeCredits(openai.status, openai.body),
  };
}
