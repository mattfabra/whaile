import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alfred-stt`;

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{ isFinal?: boolean; 0: { transcript: string } }>;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function pickRecorderMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const candidates = [
    "audio/mp4",
    "audio/aac",
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((t) => MediaRecorder.isTypeSupported(t));
}

function extensionForMime(mime: string): string {
  if (mime.includes("mp4") || mime.includes("aac") || mime.includes("m4a")) return "m4a";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("webm")) return "webm";
  if (mime.includes("wav")) return "wav";
  return "webm";
}

/** Encode PCM float as mono 16-bit WAV (fallback when MediaRecorder is unavailable). */
function encodeWav(chunks: Float32Array[], sampleRate: number): Blob {
  const length = chunks.reduce((s, c) => s + c.length, 0);
  const samples = new Float32Array(length);
  let offset = 0;
  for (const c of chunks) {
    samples.set(c, offset);
    offset += c.length;
  }

  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeString = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let pos = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    pos += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

/**
 * Prefer Apple/Safari Web Speech (native dictation engine) when available.
 * Fall back to MediaRecorder + alfred-stt cloud only when Web Speech is missing.
 */
export function useAlfredVoiceInput() {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeRef = useRef("audio/webm");

  const ctxRef = useRef<AudioContext | null>(null);
  const nodeRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const pcmRef = useRef<Float32Array[]>([]);
  const modeRef = useRef<"webspeech" | "mediarecorder" | "pcm" | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const transcriptRef = useRef("");
  const interimRef = useRef("");
  const speechWaitersRef = useRef<Array<(text: string | null) => void>>([]);

  const mounted = useRef(true);
  const generation = useRef(0);
  const requestRef = useRef<AbortController | null>(null);

  const resolveSpeechWaiters = useCallback((text: string | null) => {
    const waiters = speechWaitersRef.current;
    speechWaitersRef.current = [];
    waiters.forEach((resolve) => resolve(text));
  }, []);

  const cleanupSpeech = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (!rec) return;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      rec.abort();
    } catch {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
  }, []);

  const cleanup = useCallback(() => {
    cleanupSpeech();
    try {
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    recorderRef.current = null;
    if (nodeRef.current) nodeRef.current.onaudioprocess = null;
    nodeRef.current?.disconnect();
    sourceRef.current?.disconnect();
    gainRef.current?.disconnect();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    ctxRef.current?.close().catch(() => {});
    nodeRef.current = null;
    sourceRef.current = null;
    gainRef.current = null;
    streamRef.current = null;
    ctxRef.current = null;
    modeRef.current = null;
  }, [cleanupSpeech]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      generation.current++;
      requestRef.current?.abort();
      resolveSpeechWaiters(null);
      cleanup();
      pcmRef.current = [];
      chunksRef.current = [];
      transcriptRef.current = "";
      interimRef.current = "";
    };
  }, [cleanup, resolveSpeechWaiters]);

  const startCloudRecording = useCallback(async () => {
    const ticket = generation.current;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    if (!mounted.current || ticket !== generation.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    streamRef.current = stream;

    const mime = pickRecorderMime();
    if (mime && typeof MediaRecorder !== "undefined") {
      mimeRef.current = mime;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: mime });
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorderRef.current = recorder;
      modeRef.current = "mediarecorder";
      // No timeslice on iOS — Safari often emits corrupt/empty fragments with start(250).
      recorder.start();
      setIsRecording(true);
      return;
    }

    const ctx = new AudioContext();
    if (ctx.state === "suspended") await ctx.resume().catch(() => {});
    const source = ctx.createMediaStreamSource(stream);
    const node = ctx.createScriptProcessor(4096, 1, 1);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    pcmRef.current = [];
    node.onaudioprocess = (e) => {
      pcmRef.current.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    };
    source.connect(node);
    node.connect(gain);
    gain.connect(ctx.destination);
    ctxRef.current = ctx;
    sourceRef.current = source;
    nodeRef.current = node;
    gainRef.current = gain;
    modeRef.current = "pcm";
    setIsRecording(true);
  }, []);

  /**
   * Prefer Web Speech (Apple engine on iOS Safari). Must be invoked from a
   * user-gesture handler without awaiting first — Safari requires sync start().
   */
  const start = useCallback(async () => {
    if (streamRef.current || recorderRef.current || recognitionRef.current) return;
    generation.current++;
    setError(null);
    transcriptRef.current = "";
    interimRef.current = "";

    const SpeechRecognition = getSpeechRecognitionCtor();
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = "pt-BR";
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.onresult = (event) => {
          let finalText = "";
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const piece = event.results[i]?.[0]?.transcript || "";
            if (event.results[i]?.isFinal) finalText += piece;
            else interim += piece;
          }
          if (finalText) {
            transcriptRef.current = `${transcriptRef.current} ${finalText}`.trim();
            interimRef.current = "";
          } else {
            interimRef.current = interim.trim();
          }
        };
        recognition.onerror = (event) => {
          const code = event.error || "";
          if (code === "aborted" || code === "no-speech") return;
          console.warn("[voice-input] webspeech error", code);
          if (code === "not-allowed") {
            setError("Permissão do microfone negada. Ative o microfone nas configurações do Safari.");
          }
        };
        recognition.onend = () => {
          if (!mounted.current) return;
          if (modeRef.current === "webspeech") {
            setIsRecording(false);
            const text = `${transcriptRef.current} ${interimRef.current}`.trim();
            resolveSpeechWaiters(text || null);
            recognitionRef.current = null;
            modeRef.current = null;
          }
        };
        recognitionRef.current = recognition;
        modeRef.current = "webspeech";
        // Sync start inside the click stack (required on iOS).
        recognition.start();
        setIsRecording(true);
        return;
      } catch (error) {
        console.warn("[voice-input] webspeech start failed, falling back to cloud:", error);
        cleanupSpeech();
        modeRef.current = null;
      }
    }

    try {
      await startCloudRecording();
    } catch {
      cleanup();
      if (!mounted.current) return;
      setError("Não consegui acessar o microfone. Verifique a permissão do navegador.");
    }
  }, [cleanup, cleanupSpeech, resolveSpeechWaiters, startCloudRecording]);

  const cancel = useCallback(() => {
    generation.current++;
    requestRef.current?.abort();
    resolveSpeechWaiters(null);
    setIsTranscribing(false);
    cleanup();
    pcmRef.current = [];
    chunksRef.current = [];
    transcriptRef.current = "";
    interimRef.current = "";
    setIsRecording(false);
  }, [cleanup, resolveSpeechWaiters]);

  const stopAndTranscribe = useCallback(async (): Promise<string | null> => {
    if (!isRecording && modeRef.current !== "webspeech") return null;
    const mode = modeRef.current;

    if (mode === "webspeech") {
      setIsTranscribing(true);
      const text = await new Promise<string | null>((resolve) => {
        speechWaitersRef.current.push(resolve);
        try {
          recognitionRef.current?.stop();
        } catch {
          resolveSpeechWaiters(`${transcriptRef.current} ${interimRef.current}`.trim() || null);
        }
        // Safety: if onend never fires (Safari quirk), resolve after a short wait.
        window.setTimeout(() => {
          resolveSpeechWaiters(`${transcriptRef.current} ${interimRef.current}`.trim() || null);
        }, 1500);
      });
      if (mounted.current) setIsTranscribing(false);
      setIsRecording(false);
      recognitionRef.current = null;
      modeRef.current = null;
      const cleaned = (text || "").trim();
      if (!cleaned) {
        setError("Não captei nenhuma fala. Toque, fale com clareza e toque de novo para parar.");
        return null;
      }
      return cleaned;
    }

    let blob: Blob | null = null;
    let filename = "recording.webm";

    if (mode === "mediarecorder" && recorderRef.current) {
      const recorder = recorderRef.current;
      blob = await new Promise<Blob | null>((resolve) => {
        const finish = () => {
          const type = mimeRef.current || recorder.mimeType || "audio/webm";
          const parts = chunksRef.current;
          chunksRef.current = [];
          resolve(parts.length ? new Blob(parts, { type }) : null);
        };
        recorder.addEventListener("stop", finish, { once: true });
        try {
          if (recorder.state === "recording") recorder.requestData?.();
          recorder.stop();
        } catch {
          finish();
        }
      });
      filename = `recording.${extensionForMime(mimeRef.current)}`;
      cleanup();
      setIsRecording(false);
    } else {
      const sampleRate = ctxRef.current?.sampleRate ?? 44100;
      const chunks = pcmRef.current;
      cleanup();
      pcmRef.current = [];
      setIsRecording(false);
      blob = encodeWav(chunks, sampleRate);
      filename = "recording.wav";
    }

    if (!blob || blob.size < 2048) {
      setError("Gravação muito curta. Toque no microfone, fale e toque de novo para parar.");
      return null;
    }

    const ticket = generation.current;
    const controller = new AbortController();
    requestRef.current = controller;
    setIsTranscribing(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
      const form = new FormData();
      form.append("file", blob, filename);

      const res = await fetch(FN_URL, {
        signal: controller.signal,
        method: "POST",
        headers: {
          ...(anonKey ? { apikey: anonKey } : {}),
          Authorization: `Bearer ${token || anonKey || ""}`,
        },
        body: form,
      });
      if (!mounted.current || ticket !== generation.current) return null;
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        console.warn("[voice-input] stt failed", res.status, detail.slice(0, 200));
        let needsCredits = res.status === 402;
        try {
          const parsed = JSON.parse(detail);
          needsCredits = needsCredits || parsed?.needsCredits === true;
        } catch {
          // ignore
        }
        setError(
          res.status === 429
            ? "Muitas gravações seguidas. Espere um instante e tente de novo."
            : needsCredits
              ? "A transcrição por voz está sem créditos no momento. Digite sua pergunta ou use o ditado do teclado."
              : "Não consegui transcrever o áudio. Fale um pouco mais perto e tente novamente.",
        );
        return null;
      }
      const json = await res.json();
      if (!mounted.current || ticket !== generation.current) return null;
      const text = String(json?.text ?? "").trim();
      if (!text) {
        setError("Não captei nenhuma fala. Toque, fale com clareza e toque de novo para parar.");
        return null;
      }
      return text;
    } catch {
      if (!mounted.current || ticket !== generation.current) return null;
      setError("Falha ao transcrever o áudio. Verifique a conexão e tente novamente.");
      return null;
    } finally {
      if (mounted.current && ticket === generation.current) setIsTranscribing(false);
    }
  }, [cleanup, isRecording, resolveSpeechWaiters]);

  return { isRecording, isTranscribing, error, start, stopAndTranscribe, cancel };
}
