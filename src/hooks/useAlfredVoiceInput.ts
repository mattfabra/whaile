import { useCallback, useEffect, useRef, useState } from "react";
import { intlLocale, uiT } from "@/lib/i18n/messages";
import { DEFAULT_LOCALE, readStoredLocale } from "@/lib/i18n/locale";

type SpeechResultLike = { isFinal?: boolean; 0: { transcript: string } };

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<SpeechResultLike> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

/** The device's own speech recognition (Safari/iOS dictation, Chrome/Android). */
function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isNativeSpeechAvailable(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

function joinText(a: string, b: string): string {
  return `${a || ""} ${b || ""}`.replace(/\s+/g, " ").trim();
}

/**
 * Text of one recognition session, final and interim pieces together.
 * Some devices repeat the whole phrase so far in each new piece instead of
 * only the new words; a piece that restates what is already there replaces it.
 */
export function mergeSpeechResults(results: ArrayLike<SpeechResultLike>): string {
  let text = "";
  for (let i = 0; i < results.length; i++) {
    const piece = String(results[i]?.[0]?.transcript || "").replace(/\s+/g, " ").trim();
    if (!piece) continue;
    if (text && piece.toLowerCase().startsWith(text.toLowerCase())) text = piece;
    else text = joinText(text, piece);
  }
  return text;
}

/** Sessions that end this fast, this many times in a row, mean the device is refusing to listen. */
const QUICK_END_MS = 400;
const MAX_QUICK_ENDS = 3;
/** Ignore a stop from the same tap / double-fire right after start. */
const MIN_RECORD_MS = 650;

/**
 * Mic input for the chat composer, using only the device's native speech
 * recognition: it listens until the user taps stop, and the text goes to the
 * draft. No audio is recorded or uploaded for transcription.
 */
export function useAlfredVoiceInput() {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  /** Text from sessions that already ended, and from the one running. */
  const committedRef = useRef("");
  const sessionRef = useRef("");
  const wantListenRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const waitersRef = useRef<Array<(text: string | null) => void>>([]);
  const recordingLiveRef = useRef(false);
  const startedAtRef = useRef(0);
  const sessionStartedAtRef = useRef(0);
  const quickEndsRef = useRef(0);
  const mounted = useRef(true);

  const heard = () => joinText(committedRef.current, sessionRef.current);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current != null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const resolveWaiters = useCallback((text: string | null) => {
    const waiters = waitersRef.current;
    waitersRef.current = [];
    waiters.forEach((resolve) => resolve(text));
  }, []);

  const release = useCallback(() => {
    clearRestartTimer();
    wantListenRef.current = false;
    recordingLiveRef.current = false;
    startedAtRef.current = 0;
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

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      resolveWaiters(null);
      release();
      committedRef.current = "";
      sessionRef.current = "";
    };
  }, [release, resolveWaiters]);

  /** Ends listening after a device refusal and shows why. */
  const fail = useCallback(
    (message: string) => {
      const text = heard();
      release();
      if (!mounted.current) return;
      setIsRecording(false);
      setError(message);
      resolveWaiters(text || null);
    },
    [release, resolveWaiters],
  );

  /**
   * Must be invoked from a user-gesture handler without awaiting first:
   * Safari requires SpeechRecognition.start() in the click stack.
   */
  const start = useCallback(async () => {
    if (recognitionRef.current || wantListenRef.current) return;
    setError(null);
    committedRef.current = "";
    sessionRef.current = "";
    quickEndsRef.current = 0;

    const SpeechRecognition = getSpeechRecognitionCtor();
    if (!SpeechRecognition) {
      setError(uiT("voice.err.unsupported"));
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = intlLocale(readStoredLocale() || DEFAULT_LOCALE);
      // Keep listening through pauses until the user taps stop.
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        sessionRef.current = mergeSpeechResults(event.results);
        if (sessionRef.current) quickEndsRef.current = 0;
      };

      recognition.onerror = (event) => {
        const code = event.error || "";
        // Silence or our own stop: onend decides whether to keep listening.
        if (code === "aborted" || code === "no-speech") return;
        console.warn("[voice-input] speech recognition error", code);
        if (code === "not-allowed") fail(uiT("voice.err.micDenied"));
        else if (code === "service-not-allowed") fail(uiT("voice.err.dictationOff"));
        else if (code === "audio-capture") fail(uiT("voice.err.micAccess"));
        else if (code === "network") fail(uiT("voice.err.speechOffline"));
        else if (code === "language-not-supported") fail(uiT("voice.err.unsupported"));
      };

      recognition.onend = () => {
        if (!mounted.current || recognitionRef.current !== recognition) return;
        committedRef.current = heard();
        sessionRef.current = "";

        if (wantListenRef.current) {
          // The device closes a session after a pause: open the next one.
          const quick = Date.now() - sessionStartedAtRef.current < QUICK_END_MS;
          quickEndsRef.current = quick ? quickEndsRef.current + 1 : 0;
          if (quickEndsRef.current >= MAX_QUICK_ENDS) {
            fail(uiT("voice.err.dictationOff"));
            return;
          }
          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null;
            if (!wantListenRef.current || recognitionRef.current !== recognition) return;
            try {
              sessionStartedAtRef.current = Date.now();
              recognition.start();
            } catch (err) {
              console.warn("[voice-input] speech recognition restart failed", err);
              const text = heard();
              release();
              setIsRecording(false);
              // Keep what was heard; with nothing heard, say why it stopped.
              if (!text) setError(uiT("voice.err.noSpeech"));
              resolveWaiters(text || null);
            }
          }, 80);
          return;
        }

        const text = heard();
        recognitionRef.current = null;
        recordingLiveRef.current = false;
        setIsRecording(false);
        resolveWaiters(text || null);
      };

      recognitionRef.current = recognition;
      wantListenRef.current = true;
      sessionStartedAtRef.current = Date.now();
      // Sync start inside the click stack (required on iOS).
      recognition.start();
      recordingLiveRef.current = true;
      startedAtRef.current = Date.now();
      setIsRecording(true);
    } catch (err) {
      console.warn("[voice-input] speech recognition start failed", err);
      release();
      if (!mounted.current) return;
      setIsRecording(false);
      setError(uiT("voice.err.micAccess"));
    }
  }, [clearRestartTimer, fail, release, resolveWaiters]);

  const cancel = useCallback(() => {
    resolveWaiters(null);
    release();
    committedRef.current = "";
    sessionRef.current = "";
    setIsTranscribing(false);
    setIsRecording(false);
  }, [release, resolveWaiters]);

  const stopAndTranscribe = useCallback(async (): Promise<string | null> => {
    const rec = recognitionRef.current;

    // Listening already ended on its own: still deliver any captured text.
    if (!rec) {
      const leftover = heard();
      committedRef.current = "";
      sessionRef.current = "";
      return leftover || null;
    }

    // Same-tap / double-fire right after start: keep listening.
    if (recordingLiveRef.current && startedAtRef.current > 0 && Date.now() - startedAtRef.current < MIN_RECORD_MS) {
      return null;
    }

    setIsTranscribing(true);
    wantListenRef.current = false;
    clearRestartTimer();
    const text = await new Promise<string | null>((resolve) => {
      waitersRef.current.push(resolve);
      try {
        // stop() (not abort) lets the device deliver the last words first.
        rec.stop();
      } catch {
        resolveWaiters(heard() || null);
      }
      // Safety: if onend never fires (Safari quirk), resolve after a short wait.
      window.setTimeout(() => resolveWaiters(heard() || null), 1800);
    });
    const cleaned = (text || heard() || "").trim();
    release();
    committedRef.current = "";
    sessionRef.current = "";
    if (!mounted.current) return cleaned || null;
    setIsTranscribing(false);
    setIsRecording(false);
    if (!cleaned) {
      setError(uiT("voice.err.noSpeech"));
      return null;
    }
    return cleaned;
  }, [clearRestartTimer, release, resolveWaiters]);

  return { isRecording, isTranscribing, error, start, stopAndTranscribe, cancel };
}
