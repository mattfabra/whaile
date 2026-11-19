import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const FN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/alfred-tts`;



export function useAlfredVoice() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const urlRef = useRef<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const speakingRef = useRef<string | null>(null);
  const dispose = useCallback(() => {
    generation.current++;
    requestRef.current?.abort();
    requestRef.current = null;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.removeAttribute("src");
      audioRef.current.load();
      audioRef.current = null;
    }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  }, []);
  useEffect(() => dispose, [dispose]);

  const stop = useCallback(() => {
    dispose();
    setLoadingId(null);
    speakingRef.current = null;
    setSpeakingId(null);
  }, [dispose]);

  const speak = useCallback(
    async (id: string, text: string) => {
      if (speakingRef.current === id) {
        stop();
        return;
      }
      stop();
      if (!text?.trim()) return;

      const ticket = generation.current;
      const controller = new AbortController();
      requestRef.current = controller;
      setLoadingId(id);
      try {
        {
          const { data: sessionData } = await supabase.auth.getSession();
          const token = sessionData.session?.access_token;
          const res = await fetch(FN_URL, {
            signal: controller.signal,
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ text }),
          });
          if (!res.ok) throw new Error("tts failed");
          const blob = await res.blob();
          if (ticket !== generation.current) return;
          urlRef.current = URL.createObjectURL(blob);
        }

        if (!urlRef.current || ticket !== generation.current) return;
        const audio = new Audio(urlRef.current);
        audioRef.current = audio;
        audio.onended = stop;
        audio.onerror = stop;
        await audio.play();
        if (ticket === generation.current) { speakingRef.current = id; setSpeakingId(id); }
      } catch {
        if (ticket === generation.current) stop();
      } finally {
        if (ticket === generation.current) setLoadingId(null);
      }
    },
    [stop]
  );

  return { speak, stop, speakingId, loadingId };
}
