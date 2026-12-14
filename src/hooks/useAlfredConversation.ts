import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PcmStreamPlayer, pipeSseSpeech, unlockVoiceAudio, closeVoiceAudioContext } from "@/lib/voice/pcmPlayer";

const STT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alfred-stt`;
const TTS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alfred-tts`;

export type VoiceState = "idle" | "listening" | "transcribing" | "thinking" | "speaking";

// Detecção de fala/silêncio (VAD por energia + piso de ruído adaptativo).
const MIN_SPEECH_RMS = 0.02; // energia mínima absoluta para considerar fala
const NOISE_MULTIPLIER = 3.0; // fala precisa ser bem mais forte que o ruído ambiente
const BARGE_MULTIPLIER = 4.5; // limiar mais alto enquanto o Whaile fala
const SPEECH_FRAMES = 3; // frames seguidos acima do limiar para começar um turno
const BARGE_FRAMES = 6; // barge-in exige mais evidência (evita eco/ruído)
const SILENCE_MS = 700; // silêncio contínuo que encerra o turno
const MAX_TURN_MS = 30000; // trava de segurança
const MIN_SPEECH_MS = 350;
const PREROLL_FRAMES = 5; // ~0,4s de áudio antes do gatilho, para não cortar a 1ª sílaba
/** Tamanho mínimo de um bloco enviado ao TTS — menos emendas, prosódia melhor. */
const MIN_BLOCK_CHARS = 180;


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

interface Options {
  /** Chamado com o texto transcrito de cada turno do usuário. */
  onTranscript: (text: string) => void;
  onError?: (message: string) => void;
}

/**
 * Modo conversa do Whaile (pipeline encadeado, streamado ponta a ponta):
 *
 * - O microfone fica aberto o tempo todo, inclusive enquanto o Whaile fala —
 *   é isso que permite o barge-in (você interrompe falando, como no ChatGPT).
 * - A resposta é falada por frase, conforme ela ainda está sendo escrita:
 *   `enqueueSpeech()` recebe cada frase pronta e `endSpeech()` fecha o turno.
 * - Cada frase é sintetizada via SSE e tocada por um único player PCM, então
 *   o áudio é contínuo e começa no primeiro chunk que chega do servidor.
 */
export function useAlfredConversation({ onTranscript, onError }: Options) {
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [state, setState] = useState<VoiceState>("idle");
  const [level, setLevel] = useState(0);

  type Mode = "idle" | "listening" | "capturing" | "busy" | "speaking";

  const activeRef = useRef(false);
  const mutedRef = useRef(false);
  const pausedRef = useRef(false);
  const modeRef = useRef<Mode>("idle");

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodeRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const pcmRef = useRef<Float32Array[]>([]);
  const noiseFloorRef = useRef(0.006);

  // Fila de fala
  const queueRef = useRef<string[]>([]);
  const turnClosedRef = useRef(true);
  const drainingRef = useRef(false);
  const playerRef = useRef<PcmStreamPlayer | null>(null);
  const speakTokenRef = useRef(0);
  const speechRequests = useRef(new Set<AbortController>());
  const transcriptionRequest = useRef<AbortController | null>(null);
  const responseControllers = useRef(new WeakMap<Response, AbortController>());

  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onErrorRef.current = onError;
  });

  const setMode = useCallback((mode: Mode) => {
    modeRef.current = mode;
    setState(
      mode === "capturing" || mode === "listening"
        ? "listening"
        : mode === "speaking"
        ? "speaking"
        : mode === "busy"
        ? "thinking"
        : "idle"
    );
  }, []);

  /* --------------------------- Fala (TTS) --------------------------- */

  const stopSpeech = useCallback(() => {
    speechRequests.current.forEach(controller => controller.abort());
    speechRequests.current.clear();
    speakTokenRef.current += 1;
    queueRef.current = [];
    turnClosedRef.current = true;
    drainingRef.current = false;
    playerRef.current?.stop();
    playerRef.current = null;
  }, []);

  const fetchSpeechStream = useCallback(
    async (chunk: string, previousText: string, nextText: string): Promise<Response | null> => {
      const controller = new AbortController();
      speechRequests.current.add(controller);
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        const res = await fetch(TTS_URL, {
          signal: controller.signal,
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ text: chunk, stream: true, previousText, nextText }),
        });
        if (!res.ok) {
          speechRequests.current.delete(controller);
          const detail = await res.text().catch(() => "");
          console.error("[voice] TTS falhou:", res.status, detail.slice(0, 300));
          return null;
        }
        responseControllers.current.set(res, controller);
        return res;
      } catch (e) {
        speechRequests.current.delete(controller);
        if (controller.signal.aborted) return null;
        console.error("[voice] TTS erro de rede:", e);
        return null;
      }
    },
    []
  );


  const finishSpeakingTurn = useCallback(() => {
    playerRef.current?.stop();
    playerRef.current = null;
    if (!activeRef.current || pausedRef.current || mutedRef.current) {
      setMode("idle");
      return;
    }
    pcmRef.current = [];
    setMode("listening");
  }, [setMode]);

  const drainQueue = useCallback(async () => {
    if (drainingRef.current) return;
    drainingRef.current = true;
    const token = speakTokenRef.current;
    let previousText = "";

    try {
      while (activeRef.current && token === speakTokenRef.current) {
        if (queueRef.current.length === 0) {
          if (turnClosedRef.current) break;
          await new Promise((r) => setTimeout(r, 60));
          continue;
        }

        // Agrupa frases curtas em um bloco maior: cada requisição de TTS
        // recomeça a entonação do zero, então quanto menos emendas, mais a fala
        // soa contínua e humana.
        let block = queueRef.current.shift() as string;
        if (!turnClosedRef.current || queueRef.current.length > 0) {
          while (
            block.length < MIN_BLOCK_CHARS &&
            (queueRef.current.length > 0 || !turnClosedRef.current) &&
            token === speakTokenRef.current
          ) {
            const next = queueRef.current.shift();
            if (next) {
              block = `${block} ${next}`.trim();
              continue;
            }
            // Espera um instante pela próxima frase do streaming — mas não
            // trava a fala se a resposta acabou.
            await new Promise((r) => setTimeout(r, 80));
            if (turnClosedRef.current && queueRef.current.length === 0) break;
          }
        }
        if (token !== speakTokenRef.current || !activeRef.current) return;

        if (modeRef.current !== "speaking") setMode("speaking");

        if (!playerRef.current || playerRef.current.isStopped) {
          playerRef.current = new PcmStreamPlayer(24000);
          await playerRef.current.resume();
        }
        const player = playerRef.current;

        const nextText = queueRef.current[0] ?? "";
        const res = await fetchSpeechStream(block, previousText, nextText);
        if (token !== speakTokenRef.current || !activeRef.current) return;
        if (!res) continue;
        previousText = block;

        let audioChunks = 0;
        try { audioChunks = await pipeSseSpeech(
          res,
          player,
          () => token !== speakTokenRef.current || !activeRef.current
        ); } finally {
          const controller = responseControllers.current.get(res);
          if (controller) speechRequests.current.delete(controller);
          responseControllers.current.delete(res);
        }
        if (audioChunks === 0 && token === speakTokenRef.current) {
          console.error("[voice] TTS terminou sem nenhum chunk de áudio");
          onErrorRef.current?.("A voz do Whaile não recebeu áudio. Tente novamente.");
        }
        if (token !== speakTokenRef.current) return;
      }

      if (token !== speakTokenRef.current) return;
      // Espera o áudio já agendado terminar antes de reabrir o turno.
      await playerRef.current?.waitUntilDrained();
      if (token !== speakTokenRef.current) return;
      finishSpeakingTurn();
    } finally {
      drainingRef.current = false;
    }
  }, [fetchSpeechStream, finishSpeakingTurn, setMode]);


  /** Enfileira uma frase pronta para ser falada (pode ser chamada durante o streaming). */
  const enqueueSpeech = useCallback(
    (text: string) => {
      const clean = text?.trim();
      if (!clean || !activeRef.current || pausedRef.current) return;
      turnClosedRef.current = false;
      queueRef.current.push(clean);
      if (modeRef.current !== "speaking") setMode("speaking");
      void drainQueue();
    },
    [drainQueue, setMode]
  );

  /** Sinaliza que a resposta terminou — quando a fila esvaziar, volta a escutar. */
  const endSpeech = useCallback(() => {
    turnClosedRef.current = true;
    if (!drainingRef.current && queueRef.current.length === 0 && modeRef.current === "speaking") {
      finishSpeakingTurn();
    }
  }, [finishSpeakingTurn]);

  /** Fala um texto completo de uma vez (compatibilidade). */
  const speak = useCallback(
    async (text: string) => {
      enqueueSpeech(text);
      endSpeech();
    },
    [endSpeech, enqueueSpeech]
  );

  /* --------------------------- Escuta (STT) -------------------------- */

  const transcribe = useCallback(async (blob: Blob): Promise<string | null> => {
    const controller = new AbortController();
    transcriptionRequest.current?.abort();
    transcriptionRequest.current = controller;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
      const form = new FormData();
      form.append("file", blob, "recording.wav");
      const res = await fetch(STT_URL, {
        signal: controller.signal,
        method: "POST",
        headers: {
          ...(anonKey ? { apikey: anonKey } : {}),
          Authorization: `Bearer ${token || anonKey || ""}`,
        },
        body: form,
      });
      if (!res.ok) return null;
      const json = await res.json();
      const text = String(json?.text ?? "").trim();
      return text || null;
    } catch {
      return null;
    } finally {
      if (transcriptionRequest.current === controller) transcriptionRequest.current = null;
    }
  }, []);

  const teardownMic = useCallback(() => {
    try {
      if (nodeRef.current) nodeRef.current.onaudioprocess = null;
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

  /**
   * Abre o microfone uma única vez por sessão. O processamento de cada frame
   * decide o que fazer conforme o estado atual (escutando, gravando, falando).
   */
  const openMic = useCallback(async () => {
    if (ctxRef.current) return;

    try {
      if (!streamRef.current) {
        streamRef.current = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      }
      if (!activeRef.current) {
        streamRef.current?.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        return;
      }
      const ctx = new AudioContext();
      if (ctx.state === "suspended") await ctx.resume().catch(() => {});
      const source = ctx.createMediaStreamSource(streamRef.current);
      const node = ctx.createScriptProcessor(4096, 1, 1);

      let speechStartedAt = 0;
      let lastLoudAt = 0;
      let loudFrames = 0;

      const resetTurn = () => {
        speechStartedAt = 0;
        lastLoudAt = 0;
        loudFrames = 0;
        pcmRef.current = [];
      };

      const finish = async () => {
        const sampleRate = ctx.sampleRate;
        const chunks = pcmRef.current;
        const spokeMs = speechStartedAt ? lastLoudAt - speechStartedAt : 0;
        resetTurn();

        if (spokeMs < MIN_SPEECH_MS) {
          setMode("listening");
          return;
        }

        modeRef.current = "busy";
        setState("transcribing");
        const blob = encodeWav(chunks, sampleRate);
        const text = await transcribe(blob);
        if (!activeRef.current || pausedRef.current) return;
        if (!text || text.replace(/[^\p{L}\p{N}]/gu, "").length < 2) {
          setMode("listening");
          return;
        }
        setState("thinking");
        onTranscriptRef.current(text);
      };

      node.onaudioprocess = (e) => {
        const mode = modeRef.current;
        if (!activeRef.current || pausedRef.current || mutedRef.current) return;
        if (mode === "busy" || mode === "idle") return;

        const input = e.inputBuffer.getChannelData(0);
        let sum = 0;
        for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
        const rms = Math.sqrt(sum / input.length);
        setLevel(Math.min(1, rms * 12));

        const noise = noiseFloorRef.current;
        const speaking = mode === "speaking";
        const threshold = Math.max(
          MIN_SPEECH_RMS,
          noise * (speaking ? BARGE_MULTIPLIER : NOISE_MULTIPLIER)
        );
        const loud = rms > threshold;

        // Piso de ruído adaptativo: só aprende quando não há fala detectada
        // e o Whaile não está falando (evita calibrar em cima da própria voz).
        if (!loud && !speaking) {
          noiseFloorRef.current = noise * 0.95 + rms * 0.05;
        }

        if (speaking) {
          // Barge-in: o usuário começou a falar por cima do Whaile.
          loudFrames = loud ? loudFrames + 1 : 0;
          if (loudFrames >= BARGE_FRAMES) {
            stopSpeech();
            resetTurn();
            modeRef.current = "capturing";
            setState("listening");
            speechStartedAt = Date.now();
            lastLoudAt = speechStartedAt;
            pcmRef.current.push(new Float32Array(input));
          }
          return;
        }

        // Escutando / gravando
        pcmRef.current.push(new Float32Array(input));
        const now = Date.now();

        if (loud) {
          loudFrames += 1;
          if (loudFrames >= SPEECH_FRAMES) {
            if (!speechStartedAt) {
              speechStartedAt = now;
              modeRef.current = "capturing";
            }
            lastLoudAt = now;
          }
        } else {
          loudFrames = 0;
        }

        if (!speechStartedAt) {
          // Mantém apenas um pré-buffer curto enquanto ninguém fala.
          if (pcmRef.current.length > PREROLL_FRAMES) {
            pcmRef.current = pcmRef.current.slice(-PREROLL_FRAMES);
          }
          return;
        }

        if (now - lastLoudAt > SILENCE_MS || now - speechStartedAt > MAX_TURN_MS) {
          void finish();
        }
      };

      source.connect(node);
      node.connect(ctx.destination);
      ctxRef.current = ctx;
      sourceRef.current = source;
      nodeRef.current = node;
    } catch {
      onErrorRef.current?.("Não consegui acessar o microfone. Verifique a permissão do navegador.");
      setMode("idle");
    }
  }, [setMode, stopSpeech, transcribe]);

  /* ----------------------------- Controles ---------------------------- */

  const releaseAll = useCallback(() => {
    activeRef.current = false;
    transcriptionRequest.current?.abort();
    transcriptionRequest.current = null;
    stopSpeech();
    closeVoiceAudioContext();
    teardownMic();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    pcmRef.current = [];
  }, [stopSpeech, teardownMic]);

  const start = useCallback(async () => {
    // Deve ser a primeira chamada: resume() precisa acontecer enquanto o gesto
    // que abriu o modo de voz ainda está ativo no navegador.
    await unlockVoiceAudio(24000);
    activeRef.current = true;
    pausedRef.current = false;
    mutedRef.current = false;
    setIsMuted(false);
    setIsActive(true);
    setMode("listening");
    // Destrava o áudio de saída ainda dentro do gesto do usuário — sem isso o
    // navegador (principalmente dentro de iframe) deixa o contexto suspenso e
    // a fala do Whaile é agendada em silêncio.
    await openMic();
  }, [openMic, setMode]);


  const stop = useCallback(() => {
    activeRef.current = false;
    pausedRef.current = false;
    releaseAll();
    setIsActive(false);
    setMode("idle");
  }, [releaseAll, setMode]);

  /** Pausa a conversa (ex.: enquanto um modal de confirmação está aberto). */
  const pause = useCallback(() => {
    pausedRef.current = true;
    stopSpeech();
    pcmRef.current = [];
    setMode("idle");
  }, [setMode, stopSpeech]);

  const resume = useCallback(() => {
    if (!activeRef.current) return;
    pausedRef.current = false;
    pcmRef.current = [];
    setMode(mutedRef.current ? "idle" : "listening");
    void openMic();
  }, [openMic, setMode]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setIsMuted(next);
    if (next) {
      stopSpeech();
      pcmRef.current = [];
      setMode("idle");
    } else if (activeRef.current && !pausedRef.current) {
      setMode("listening");
      void openMic();
    }
  }, [openMic, setMode, stopSpeech]);

  useEffect(() => () => releaseAll(), [releaseAll]);

  return {
    isActive,
    isMuted,
    state,
    level,
    start,
    stop,
    pause,
    resume,
    speak,
    enqueueSpeech,
    endSpeech,
    toggleMute,
  };
}
