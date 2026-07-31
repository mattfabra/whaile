import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const STT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alfred-stt`;
const TTS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alfred-tts`;

export type VoiceState = "idle" | "listening" | "transcribing" | "thinking" | "speaking";

// Detecção de fala/silêncio (VAD por energia + piso de ruído adaptativo).
const MIN_SPEECH_RMS = 0.022; // energia mínima absoluta para considerar fala
const NOISE_MULTIPLIER = 3.2; // fala precisa ser bem mais forte que o ruído ambiente
const CALIBRATION_MS = 500; // tempo medindo o ruído do ambiente
const SPEECH_FRAMES = 3; // frames seguidos acima do limiar para começar um turno
const SILENCE_MS = 1200; // silêncio contínuo que encerra o turno
const MAX_TURN_MS = 30000; // trava de segurança
const MIN_SPEECH_MS = 400;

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

/** Quebra o texto em blocos curtos para o áudio começar a tocar bem mais rápido. */
function splitForSpeech(text: string, maxChars = 170): string[] {
  const sentences = text.match(/[^.!?\n]+[.!?\n]*\s*/g) ?? [text];
  const out: string[] = [];
  let current = "";
  for (const s of sentences) {
    if (s.length > maxChars) {
      if (current.trim()) out.push(current.trim());
      current = "";
      for (let i = 0; i < s.length; i += maxChars) out.push(s.slice(i, i + maxChars).trim());
      continue;
    }
    if (current.length + s.length > maxChars) {
      if (current.trim()) out.push(current.trim());
      current = "";
    }
    current += s;
  }
  if (current.trim()) out.push(current.trim());
  return out.filter(Boolean);
}

interface Options {
  /** Chamado com o texto transcrito de cada turno do usuário. */
  onTranscript: (text: string) => void;
  onError?: (message: string) => void;
}

/**
 * Modo conversa do Alfred: escuta → transcreve → (o chamador responde) → fala →
 * volta a escutar automaticamente, até o usuário encerrar.
 */
export function useAlfredConversation({ onTranscript, onError }: Options) {
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [state, setState] = useState<VoiceState>("idle");
  const [level, setLevel] = useState(0);

  const activeRef = useRef(false);
  const mutedRef = useRef(false);
  const pausedRef = useRef(false);
  const busyRef = useRef(false); // turno enviado: não reabrir o microfone
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodeRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const pcmRef = useRef<Float32Array[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const listeningRef = useRef(false);
  const speakTokenRef = useRef(0);

  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onErrorRef.current = onError;
  });

  const teardownMic = useCallback(() => {
    listeningRef.current = false;
    try {
      nodeRef.current?.disconnect();
      sourceRef.current?.disconnect();
    } catch {
      /* noop */
    }
    nodeRef.current = null;
    sourceRef.current = null;
    ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    setLevel(0);
  }, []);

  const releaseAll = useCallback(() => {
    speakTokenRef.current += 1;
    busyRef.current = false;
    teardownMic();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  }, [teardownMic]);

  const transcribe = useCallback(async (blob: Blob): Promise<string | null> => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const form = new FormData();
      form.append("file", blob, "recording.wav");
      const res = await fetch(STT_URL, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: form,
      });
      if (!res.ok) return null;
      const json = await res.json();
      const text = String(json?.text ?? "").trim();
      return text || null;
    } catch {
      return null;
    }
  }, []);

  /** Abre o microfone e encerra o turno sozinho quando detecta silêncio. */
  const listen = useCallback(async () => {
    if (!activeRef.current || pausedRef.current || mutedRef.current || busyRef.current) return;
    if (listeningRef.current) return;

    try {
      if (!streamRef.current) {
        streamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      }
      const ctx = new AudioContext();
      if (ctx.state === "suspended") await ctx.resume().catch(() => {});
      const source = ctx.createMediaStreamSource(streamRef.current);
      const node = ctx.createScriptProcessor(4096, 1, 1);

      pcmRef.current = [];
      listeningRef.current = true;
      setState("listening");

      const startedAt = Date.now();
      let speechStartedAt = 0;
      let lastLoudAt = 0;
      let loudFrames = 0;
      let noiseFloor = 0;
      let noiseSamples = 0;

      const finish = async () => {
        if (!listeningRef.current) return;
        const sampleRate = ctx.sampleRate;
        const chunks = pcmRef.current;
        pcmRef.current = [];
        teardownMic();

        const spokeMs = speechStartedAt ? lastLoudAt - speechStartedAt : 0;
        if (spokeMs < MIN_SPEECH_MS) {
          // Nada de útil foi dito — volta a escutar.
          if (activeRef.current && !pausedRef.current) setTimeout(() => listen(), 120);
          return;
        }

        busyRef.current = true; // a partir daqui, ruído não reabre o microfone
        setState("transcribing");
        const blob = encodeWav(chunks, sampleRate);
        const text = await transcribe(blob);
        if (!activeRef.current) return;
        if (!text || text.replace(/[^\p{L}\p{N}]/gu, "").length < 2) {
          busyRef.current = false;
          setTimeout(() => listen(), 120);
          return;
        }
        setState("thinking");
        onTranscriptRef.current(text);
      };

      node.onaudioprocess = (e) => {
        if (!listeningRef.current) return;
        const input = e.inputBuffer.getChannelData(0);
        pcmRef.current.push(new Float32Array(input));

        let sum = 0;
        for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
        const rms = Math.sqrt(sum / input.length);
        setLevel(Math.min(1, rms * 12));

        const now = Date.now();

        // Calibra o ruído do ambiente nos primeiros milissegundos do turno.
        if (now - startedAt < CALIBRATION_MS) {
          noiseFloor = (noiseFloor * noiseSamples + rms) / (noiseSamples + 1);
          noiseSamples += 1;
          return;
        }

        const threshold = Math.max(MIN_SPEECH_RMS, noiseFloor * NOISE_MULTIPLIER);

        if (rms > threshold) {
          loudFrames += 1;
          if (loudFrames >= SPEECH_FRAMES) {
            if (!speechStartedAt) speechStartedAt = now;
            lastLoudAt = now;
          }
        } else {
          loudFrames = 0;
        }

        const heardSomething = speechStartedAt > 0;
        if (heardSomething && now - lastLoudAt > SILENCE_MS) {
          void finish();
        } else if (now - startedAt > MAX_TURN_MS) {
          void finish();
        }
      };

      source.connect(node);
      node.connect(ctx.destination);
      ctxRef.current = ctx;
      sourceRef.current = source;
      nodeRef.current = node;
    } catch {
      listeningRef.current = false;
      onErrorRef.current?.("Não consegui acessar o microfone. Verifique a permissão do navegador.");
      setState("idle");
    }
  }, [teardownMic, transcribe]);

  /** Gera o áudio de um trecho no servidor. */
  const fetchSpeech = useCallback(async (chunk: string): Promise<string | null> => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch(TTS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ text: chunk, speed: 1.12 }),
      });
      if (!res.ok) return null;
      return URL.createObjectURL(await res.blob());
    } catch {
      return null;
    }
  }, []);

  /**
   * Fala um texto e, ao terminar, volta a escutar. O texto é dividido em trechos
   * curtos: o primeiro toca assim que fica pronto enquanto os próximos são
   * gerados em paralelo — isso reduz muito o tempo até o Alfred começar a falar.
   */
  const speak = useCallback(
    async (text: string) => {
      if (!activeRef.current || !text?.trim()) return;
      teardownMic();
      busyRef.current = true;
      setState("speaking");

      const token = ++speakTokenRef.current;
      const parts = splitForSpeech(text);
      const jobs: Array<Promise<string | null>> = [];
      const kick = (i: number) => {
        if (i < parts.length && !jobs[i]) jobs[i] = fetchSpeech(parts[i]);
      };
      kick(0);
      kick(1);

      const finishTurn = () => {
        busyRef.current = false;
        if (activeRef.current && !pausedRef.current) void listen();
        else setState("idle");
      };

      try {
        for (let i = 0; i < parts.length; i++) {
          kick(i);
          kick(i + 1);
          kick(i + 2);
          const url = await jobs[i];
          if (token !== speakTokenRef.current || !activeRef.current || pausedRef.current) {
            if (url) URL.revokeObjectURL(url);
            return;
          }
          if (!url) continue;

          await new Promise<void>((resolve) => {
            const audio = new Audio(url);
            audioRef.current = audio;
            const done = () => {
              URL.revokeObjectURL(url);
              if (audioRef.current === audio) audioRef.current = null;
              resolve();
            };
            audio.onended = done;
            audio.onerror = done;
            audio.play().catch(done);
          });

          if (token !== speakTokenRef.current) return;
        }
        finishTurn();
      } catch {
        if (token === speakTokenRef.current) finishTurn();
      }
    },
    [fetchSpeech, listen, teardownMic]
  );

  const start = useCallback(async () => {
    activeRef.current = true;
    pausedRef.current = false;
    mutedRef.current = false;
    busyRef.current = false;
    setIsMuted(false);
    setIsActive(true);
    await listen();
  }, [listen]);

  const stop = useCallback(() => {
    activeRef.current = false;
    pausedRef.current = false;
    releaseAll();
    setIsActive(false);
    setState("idle");
  }, [releaseAll]);

  /** Pausa a escuta (ex.: enquanto um modal de confirmação está aberto). */
  const pause = useCallback(() => {
    pausedRef.current = true;
    speakTokenRef.current += 1;
    busyRef.current = false;
    teardownMic();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setState("idle");
  }, [teardownMic]);

  const resume = useCallback(() => {
    if (!activeRef.current) return;
    pausedRef.current = false;
    busyRef.current = false;
    void listen();
  }, [listen]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setIsMuted(next);
    if (next) {
      teardownMic();
      setState("idle");
    } else if (activeRef.current && !pausedRef.current) {
      busyRef.current = false;
      void listen();
    }
  }, [listen, teardownMic]);

  useEffect(() => () => releaseAll(), [releaseAll]);

  return { isActive, isMuted, state, level, start, stop, pause, resume, speak, toggleMute };
}
