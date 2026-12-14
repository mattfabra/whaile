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

/** Apple Safari/iOS: native dictation. Elsewhere MediaRecorder+cloud is more reliable for tap-to-talk. */
export function shouldPreferWebSpeech(ua = typeof navigator !== "undefined" ? navigator.userAgent : "", vendor = typeof navigator !== "undefined" ? navigator.vendor : "", maxTouchPoints = typeof navigator !== "undefined" ? navigator.maxTouchPoints : 0): boolean {
  if (!ua && !vendor) return false;
  const appleMobile = /iPhone|iPad|iPod/i.test(ua);
  const ipadOs = /Macintosh/i.test(ua) && maxTouchPoints > 1;
  const safariDesktop = /Safari/i.test(ua) && /Apple/i.test(vendor) && !/CriOS|FxiOS|EdgiOS|Chrome|Chromium|Android/i.test(ua);
  return appleMobile || ipadOs || safariDesktop;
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

function harvestTranscript(finalText: string, interim: string): string {
  return `${finalText || ""} ${interim || ""}`.replace(/\s+/g, " ").trim();
}

/**
 * Mic input for chat composer.
 * - Apple: Web Speech (native), continuous + auto-restart until the user taps stop.
 * - Android/desktop Chromium: MediaRecorder + alfred-stt (tap-to-talk is more reliable).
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
  const wantListenRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const speechWaitersRef = useRef<Array<(text: string | null) => void>>([]);
  /** After an empty Web Speech capture, force cloud path once. */
  const preferCloudOnceRef = useRef(false);
  /** Sync recording flag for click handlers (React state lags one frame). */
  const recordingLiveRef = useRef(false);
  /** Ignore accidental stop from the same tap / double-fire right after start. */
  const recordingStartedAtRef = useRef(0);
  const MIN_RECORD_MS = 650;

  const mounted = useRef(true);
  const generation = useRef(0);
  const requestRef = useRef<AbortController | null>(null);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current != null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const resolveSpeechWaiters = useCallback((text: string | null) => {
    const waiters = speechWaitersRef.current;
    speechWaitersRef.current = [];
    waiters.forEach((resolve) => resolve(text));
  }, []);

  const cleanupSpeech = useCallback(() => {
    clearRestartTimer();
    wantListenRef.current = false;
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
  }, [clearRestartTimer]);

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
      recordingLiveRef.current = true;
      recordingStartedAtRef.current = Date.now();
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
    recordingLiveRef.current = true;
    recordingStartedAtRef.current = Date.now();
    setIsRecording(true);
  }, []);

  const startWebSpeech = useCallback((): boolean => {
    const SpeechRecognition = getSpeechRecognitionCtor();
    if (!SpeechRecognition) return false;

    try {
      const recognition = new SpeechRecognition();
      // continuous=true keeps listening until the user taps stop. With false,
      // Chrome/Safari end after a short silence and the transcript was dropped
      // before stopAndTranscribe ran — the "não captei nenhuma fala" bug.
      recognition.lang = "pt-BR";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        let finalText = "";
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const piece = result?.[0]?.transcript || "";
          if (result?.isFinal) finalText += piece;
          else interim += piece;
        }
        if (finalText) {
          transcriptRef.current = harvestTranscript(transcriptRef.current, finalText);
          interimRef.current = "";
        } else {
          interimRef.current = interim.trim();
        }
      };

      recognition.onerror = (event) => {
        const code = event.error || "";
        // no-speech / aborted: common while waiting; onend will restart if still listening.
        if (code === "aborted" || code === "no-speech" || code === "audio-capture") return;
        console.warn("[voice-input] webspeech error", code);
        if (code === "not-allowed") {
          wantListenRef.current = false;
          setError("Permissão do microfone negada. Ative o microfone nas configurações do navegador.");
        } else if (code === "network") {
          // Force cloud next time — Web Speech needs connectivity to the vendor STT.
          preferCloudOnceRef.current = true;
          wantListenRef.current = false;
          setError("Reconhecimento de voz sem rede. Toque de novo para gravar e enviar o áudio.");
        }
      };

      recognition.onend = () => {
        if (!mounted.current) return;
        // Keep listening across Chrome/Safari session boundaries until the user stops.
        if (wantListenRef.current && modeRef.current === "webspeech" && recognitionRef.current === recognition) {
          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null;
            if (!wantListenRef.current || recognitionRef.current !== recognition) return;
            try {
              recognition.start();
            } catch (err) {
              console.warn("[voice-input] webspeech restart failed", err);
              wantListenRef.current = false;
              recordingLiveRef.current = false;
              setIsRecording(false);
              const text = harvestTranscript(transcriptRef.current, interimRef.current);
              resolveSpeechWaiters(text || null);
              recognitionRef.current = null;
              modeRef.current = null;
            }
          }, 60);
          return;
        }

        recordingLiveRef.current = false;
        setIsRecording(false);
        const text = harvestTranscript(transcriptRef.current, interimRef.current);
        resolveSpeechWaiters(text || null);
        if (recognitionRef.current === recognition) recognitionRef.current = null;
        if (modeRef.current === "webspeech") modeRef.current = null;
      };

      recognitionRef.current = recognition;
      modeRef.current = "webspeech";
      wantListenRef.current = true;
      // Sync start inside the click stack (required on iOS).
      recognition.start();
      recordingLiveRef.current = true;
      recordingStartedAtRef.current = Date.now();
      setIsRecording(true);
      return true;
    } catch (error) {
      console.warn("[voice-input] webspeech start failed, falling back to cloud:", error);
      cleanupSpeech();
      modeRef.current = null;
      return false;
    }
  }, [cleanupSpeech, clearRestartTimer, resolveSpeechWaiters]);

  /**
   * Must be invoked from a user-gesture handler without awaiting first on Apple —
   * Safari requires sync SpeechRecognition.start() in the click stack.
   */
  const start = useCallback(async () => {
    if (streamRef.current || recorderRef.current || recognitionRef.current || wantListenRef.current) return;
    generation.current++;
    setError(null);
    transcriptRef.current = "";
    interimRef.current = "";

    const forceCloud = preferCloudOnceRef.current;
    preferCloudOnceRef.current = false;
    const useWebSpeech = !forceCloud && shouldPreferWebSpeech() && !!getSpeechRecognitionCtor();

    if (useWebSpeech) {
      if (startWebSpeech()) return;
    }

    try {
      await startCloudRecording();
    } catch {
      cleanup();
      if (!mounted.current) return;
      setError("Não consegui acessar o microfone. Verifique a permissão do navegador.");
    }
  }, [cleanup, startCloudRecording, startWebSpeech]);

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
    recordingLiveRef.current = false;
    recordingStartedAtRef.current = 0;
    setIsRecording(false);
  }, [cleanup, resolveSpeechWaiters]);

  const stopAndTranscribe = useCallback(async (): Promise<string | null> => {
    const mode = modeRef.current;
    const leftover = harvestTranscript(transcriptRef.current, interimRef.current);
    const live = recordingLiveRef.current || isRecording;

    // Same-tap / double-fire right after start: keep listening (esp. open chat composer).
    if (live && recordingStartedAtRef.current > 0) {
      const elapsed = Date.now() - recordingStartedAtRef.current;
      if (elapsed < MIN_RECORD_MS) return null;
    }

    // Recognition may have already ended; still deliver any captured text.
    if (mode !== "webspeech" && !live) {
      if (leftover) {
        transcriptRef.current = "";
        interimRef.current = "";
        return leftover;
      }
      return null;
    }

    if (mode === "webspeech" || wantListenRef.current) {
      setIsTranscribing(true);
      wantListenRef.current = false;
      clearRestartTimer();
      const text = await new Promise<string | null>((resolve) => {
        speechWaitersRef.current.push(resolve);
        try {
          recognitionRef.current?.stop();
        } catch {
          resolveSpeechWaiters(harvestTranscript(transcriptRef.current, interimRef.current) || null);
        }
        // Safety: if onend never fires (Safari quirk), resolve after a short wait.
        window.setTimeout(() => {
          resolveSpeechWaiters(harvestTranscript(transcriptRef.current, interimRef.current) || null);
        }, 1800);
      });
      if (mounted.current) setIsTranscribing(false);
      recordingLiveRef.current = false;
      recordingStartedAtRef.current = 0;
      setIsRecording(false);
      recognitionRef.current = null;
      modeRef.current = null;
      const cleaned = (text || leftover || "").trim();
      transcriptRef.current = "";
      interimRef.current = "";
      if (!cleaned) {
        preferCloudOnceRef.current = true;
        setError("Não captei a fala. Toque de novo — na próxima vou gravar o áudio direto.");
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
      recordingLiveRef.current = false;
      recordingStartedAtRef.current = 0;
      setIsRecording(false);
    } else {
      const sampleRate = ctxRef.current?.sampleRate ?? 44100;
      const chunks = pcmRef.current;
      cleanup();
      pcmRef.current = [];
      recordingLiveRef.current = false;
      recordingStartedAtRef.current = 0;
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
  }, [cleanup, clearRestartTimer, isRecording, resolveSpeechWaiters]);

  return { isRecording, isTranscribing, error, start, stopAndTranscribe, cancel };
}
