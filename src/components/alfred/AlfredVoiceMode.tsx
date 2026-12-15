import React, { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Loader2, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAlfredChat } from "@/hooks/useAlfredChat";
import { useAlfredConversation } from "@/hooks/useAlfredConversation";
import { useAlfredOperationExecutor } from "@/hooks/useAlfredOperationExecutor";
import { useAlfredModalExecution } from "@/hooks/useAlfredModalExecution";
import { AlfredConfirmationModal } from "@/components/alfred/AlfredConfirmationModal";
import { AlfredLiquidityDialog } from "@/components/alfred/AlfredLiquidityDialog";
import { unlockVoiceAudio } from "@/lib/voice/pcmPlayer";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { SHOW_WHAILE_MASCOT } from "@/lib/theme/mascot";
import { useLanguage } from "@/contexts/LanguageContext";
import type { MessageKey } from "@/lib/i18n/messages";

const STATE_LABEL_KEYS: Record<string, MessageKey> = {
  idle: "voice.paused",
  listening: "voice.listening",
  transcribing: "voice.transcribing",
  thinking: "voice.thinking",
  speaking: "voice.speaking",
};

/**
 * Última fronteira de frase dentro do texto ainda não falado.
 *
 * Preferimos blocos maiores (2 frases ou ~180 caracteres): cada requisição de
 * TTS recomeça a entonação do zero, então cortar cedo demais é o que mais deixa
 * a fala com cara de robô.
 */
function lastSentenceBoundary(text: string): number {
  const match = /^[\s\S]*[.!?…](\s|$)/.exec(text);
  if (match && match[0].trim().length >= 120) return match[0].length;
  // Primeira frase do turno: solta mais cedo para o Whaile começar a falar logo.
  if (match && match[0].trim().length >= 40) return match[0].length;
  // Frases muito longas sem pontuação: quebra numa vírgula para não atrasar a fala.
  if (text.length > 220) {
    const comma = text.lastIndexOf(", ");
    if (comma > 100) return comma + 2;
  }
  return 0;
}


const VoiceSession: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useLanguage();
  const {
    messages,
    sendMessage,
    confirmationData,
    confirmOperation,
    beginExecution,
    cancelOperation,
    dismissConfirmation,
    initializeWelcome,
  } = useAlfredChat();

  const { execute, isExecuting } = useAlfredOperationExecutor({ whaileConfirmed: true });
  const consumedRef = useRef<Record<string, number>>({});
  const skipRef = useRef<Set<string>>(new Set());
  const doneRef = useRef<Set<string>>(new Set());
  const pendingRef = useRef(false);

  const conversation = useAlfredConversation({
    onTranscript: (text) => {
      pendingRef.current = true;
      sendMessage(text, { voiceMode: true });
    },
    onError: (msg) => toast.error(msg),
  });

  const { enqueueSpeech, endSpeech, start, stop, pause, resume, isActive } = conversation;

  useEffect(() => {
    initializeWelcome();
    void start();
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Fala a resposta enquanto ela ainda está sendo escrita: cada frase completa
   * já vai para a fila de áudio, então o Whaile começa a falar em ~1s em vez de
   * esperar o texto inteiro.
   */
  useEffect(() => {
    if (!isActive || !pendingRef.current) return;
    const last = [...messages].reverse().find((m) => m.role === "assistant");
    if (!last || doneRef.current.has(last.id)) return;

    const content = last.content || "";

    // Se a resposta contém JSON de operação, não falamos durante o streaming —
    // o modal vai abrir e a voz é pausada de qualquer forma.
    if (content.includes("{")) skipRef.current.add(last.id);

    if (skipRef.current.has(last.id)) {
      if (!last.isStreaming) {
        doneRef.current.add(last.id);
        pendingRef.current = false;
        if (content.trim() && !content.includes("{")) {
          enqueueSpeech(content);
          endSpeech();
        }
      }
      return;
    }

    const consumed = consumedRef.current[last.id] ?? 0;
    const remaining = content.slice(consumed);

    if (last.isStreaming) {
      const cut = lastSentenceBoundary(remaining);
      if (cut > 0) {
        enqueueSpeech(remaining.slice(0, cut));
        consumedRef.current[last.id] = consumed + cut;
      }
      return;
    }

    if (remaining.trim()) enqueueSpeech(remaining);
    consumedRef.current[last.id] = content.length;
    doneRef.current.add(last.id);
    pendingRef.current = false;
    endSpeech();
  }, [messages, isActive, enqueueSpeech, endSpeech]);

  // Enquanto um modal de confirmação está aberto, a voz fica em silêncio.
  useEffect(() => {
    if (confirmationData) pause();
    else if (isActive) resume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmationData]);


  const runAlfredExecution = useAlfredModalExecution({
    execute,
    confirmOperation,
    dismissConfirmation,
    beginExecution,
    logPrefix: "AlfredVoiceMode",
  });

  const handleConfirm = async () => {
    if (!confirmationData) return;
    await runAlfredExecution(confirmationData);
  };

  const busy = conversation.state === "transcribing" || conversation.state === "thinking";

  return (
    <>
      <div className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] sm:bottom-4 left-1/2 z-[60] w-[min(92vw,420px)] -translate-x-1/2">
        <div className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-card/95 px-4 py-3 shadow-xl backdrop-blur">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
            {conversation.state === "listening" && (
              <span
                className="absolute inset-0 rounded-full border-2 border-primary/60"
                style={{ transform: `scale(${1 + conversation.level * 0.5})`, transition: "transform 80ms linear" }}
              />
            )}
            {SHOW_WHAILE_MASCOT ? (
              <WhaileAvatar
                size={40}
                busy={busy || conversation.state === "speaking"}
                className="relative z-10"
              />
            ) : (
              <span className="relative z-10 text-sm font-semibold">W</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{t("voice.title")}</p>
            <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              {busy && <Loader2 className="h-3 w-3 animate-spin" />}
              {conversation.state === "speaking" && <Volume2 className="h-3 w-3 text-primary" />}
              {conversation.isMuted
                ? t("voice.micOff")
                : t(STATE_LABEL_KEYS[conversation.state] || "voice.paused")}
            </p>
          </div>

          <button
            type="button"
            onClick={conversation.toggleMute}
            aria-label={conversation.isMuted ? t("voice.micOnAria") : t("voice.micOffAria")}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full border transition-colors",
              conversation.isMuted
                ? "border-border bg-muted text-muted-foreground"
                : "border-primary/30 bg-primary/10 text-primary"
            )}
          >
            {conversation.isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("voice.endAria")}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
          >
            <PhoneOff className="h-4 w-4" />
          </button>
        </div>
      </div>

      {confirmationData && confirmationData.operation === "liquidez" ? (
        <AlfredLiquidityDialog
          key={confirmationData.id || `liq-${confirmationData.summary}`}
          data={confirmationData}
          onExecute={async () => {
            await confirmOperation({ success: true });
          }}
          onCancel={cancelOperation}
        />
      ) : confirmationData ? (
        <AlfredConfirmationModal
          key={confirmationData.id || `${confirmationData.operation || "op"}-${confirmationData.summary}`}
          data={confirmationData}
          onConfirm={handleConfirm}
          onCancel={cancelOperation}
          isExecuting={isExecuting}
        />
      ) : null}
    </>
  );
};

/**
 * Modo conversa global: fica montado no app inteiro, então o usuário continua
 * falando com o Whaile enquanto navega pelas páginas da Whaile.
 */
export const AlfredVoiceMode: React.FC = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      // O evento nasce diretamente do clique no botão. Destravar aqui preserva
      // a ativação do usuário; esperar o componente montar já é tarde em Safari
      // e em previews dentro de iframe.
      void unlockVoiceAudio(24000);
      setOpen((prev) => (typeof detail.open === "boolean" ? detail.open : !prev));
    };
    window.addEventListener("alfred:voice-mode", handler as EventListener);
    return () => window.removeEventListener("alfred:voice-mode", handler as EventListener);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  if (!open) return null;
  return <VoiceSession onClose={close} />;
};
