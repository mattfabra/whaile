import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Minus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlfredChatPanel } from "@/components/alfred/AlfredChatPanel";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { ChatMemoryOptions } from '@/components/alfred/ChatMemoryOptions';
import { useAuth } from '@/contexts/AuthContext';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { readUserMemory, subscribeUserMemory } from '@/services/alfred/userMemoryService';

/** Rotas onde a bolha não deve aparecer (Home já tem o chat embutido). */
const HIDDEN_PATHS = ["/", "/auth", "/confirm"];

export const AlfredFloatingWidget: React.FC = () => {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();
  const { tokens = [] } = useUnifiedWallet();
  const preferences = React.useSyncExternalStore(subscribeUserMemory, () => readUserMemory(user?.id));

  const hidden = HIDDEN_PATHS.includes(location.pathname.replace(/\/+$/, "") || "/");

  // Abrir via evento global (launchers e atalhos existentes)
  useEffect(() => {
    if (hidden) return;
    const handler = () => setIsOpen(true);
    window.addEventListener("alfred:open", handler);
    return () => window.removeEventListener("alfred:open", handler);
  }, [hidden]);


  if (hidden) return null;

  return (
    <>
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          aria-label="Abrir o Whaile"
          className={cn(
            "fixed right-1 z-50 h-24 w-24 overflow-visible rounded-none border-0 bg-transparent p-0 shadow-none hover:bg-transparent focus-visible:ring-offset-0 sm:right-3 sm:h-28 sm:w-28",
            "bottom-[calc(0.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(0.75rem+env(safe-area-inset-bottom))]"
          )}
        >
          <WhaileAvatar size={96} interactive={preferences.eyeTracking !== false} className="drop-shadow-lg transition-transform duration-200 active:scale-90 sm:[&>svg]:h-28 sm:[&>svg]:w-28" />
        </Button>
      )}

      {isOpen && (
        <div
          className={cn(
            "fixed z-50 flex flex-col rounded-2xl border border-border bg-background shadow-2xl overflow-hidden",
            "right-3 left-3 sm:left-auto",
            "bottom-[calc(0.75rem+env(safe-area-inset-bottom))]",
            "sm:right-4 sm:bottom-4 sm:w-[380px]",
            "h-[70vh] max-h-[560px]"
          )}
          role="dialog"
          aria-label="Chat da Whaile"
        >
          <div className="shrink-0 border-b border-border bg-muted/40 px-3 py-2">
            <p className="mb-1 text-center text-xs leading-snug text-muted-foreground">O Whaile é uma IA e pode cometer erros. Confira as respostas e os valores antes de confirmar.</p>
            <div className="flex min-w-0 items-center justify-between">
              <div className="flex min-w-0 items-center gap-2">
                <WhaileAvatar size={56} interactive={preferences.eyeTracking !== false} />
                <ChatMemoryOptions owner={user?.id} tokens={tokens} />
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setIsOpen(false)}
                  aria-label="Minimizar"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => setIsOpen(false)}
                  aria-label="Fechar"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <AlfredChatPanel variant="floating" onRequestOpen={() => setIsOpen(true)} />
        </div>
      )}
    </>
  );
};
