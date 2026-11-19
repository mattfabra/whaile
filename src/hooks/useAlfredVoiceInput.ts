import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alfred-stt`;

// Codifica PCM float em um WAV mono 16-bit completo (decodificável em qualquer navegador).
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

export function useAlfredVoiceInput() {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodeRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const pcmRef = useRef<Float32Array[]>([]);

  const mounted = useRef(true);
  const generation = useRef(0);
  const requestRef = useRef<AbortController | null>(null);
  const cleanup = useCallback(() => {
    if (nodeRef.current) nodeRef.current.onaudioprocess = null;
    nodeRef.current?.disconnect();
    sourceRef.current?.disconnect();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    ctxRef.current?.close().catch(() => {});
    nodeRef.current = null;
    sourceRef.current = null;
    streamRef.current = null;
    ctxRef.current = null;
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; generation.current++; requestRef.current?.abort(); cleanup(); pcmRef.current = []; };
  }, [cleanup]);

  const start = useCallback(async () => {
    if (streamRef.current) return;
    const ticket = ++generation.current;
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current || ticket !== generation.current) { stream.getTracks().forEach(t => t.stop()); return; }
      streamRef.current = stream;
      const ctx = new AudioContext();
      ctxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const node = ctx.createScriptProcessor(4096, 1, 1);
      pcmRef.current = [];
      node.onaudioprocess = (e) => {
        pcmRef.current.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      };
      source.connect(node);
      node.connect(ctx.destination);

      streamRef.current = stream;
      ctxRef.current = ctx;
      sourceRef.current = source;
      nodeRef.current = node;
      setIsRecording(true);
    } catch {
      cleanup();
      if (!mounted.current) return;
      setError("Não consegui acessar o microfone. Verifique a permissão do navegador.");
    }
  }, [cleanup]);

  const cancel = useCallback(() => {
    generation.current++;
    requestRef.current?.abort();
    setIsTranscribing(false);
    cleanup();
    pcmRef.current = [];
    setIsRecording(false);
  }, [cleanup]);

  /** Encerra a gravação e devolve o texto transcrito (ou null). */
  const stopAndTranscribe = useCallback(async (): Promise<string | null> => {
    if (!isRecording) return null;
    const sampleRate = ctxRef.current?.sampleRate ?? 44100;
    const chunks = pcmRef.current;
    cleanup();
    pcmRef.current = [];
    setIsRecording(false);

    const blob = encodeWav(chunks, sampleRate);
    if (blob.size < 4096) {
      setError("Gravação muito curta. Segure o botão e fale novamente.");
      return null;
    }

    const ticket = generation.current;
    const controller = new AbortController();
    requestRef.current = controller;
    setIsTranscribing(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const form = new FormData();
      form.append("file", blob, "recording.wav");

      const res = await fetch(FN_URL, {
        signal: controller.signal,
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: form,
      });
      if (!mounted.current || ticket !== generation.current) return null;
      if (!res.ok) {
        setError("Não consegui entender o áudio. Tente novamente.");
        return null;
      }
      const json = await res.json();
      if (!mounted.current || ticket !== generation.current) return null;
      const text = String(json?.text ?? "").trim();
      if (!text) {
        setError("Não captei nenhuma fala. Tente novamente.");
        return null;
      }
      return text;
    } catch {
      if (!mounted.current || ticket !== generation.current) return null;
      setError("Falha ao transcrever o áudio.");
      return null;
    } finally {
      if (mounted.current && ticket === generation.current) setIsTranscribing(false);
    }
  }, [cleanup, isRecording]);

  return { isRecording, isTranscribing, error, start, stopAndTranscribe, cancel };
}
