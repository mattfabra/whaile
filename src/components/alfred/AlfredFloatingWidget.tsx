import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Minus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlfredChatPanel } from "@/components/alfred/AlfredChatPanel";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";

/** Rotas onde a bolha não deve aparecer (Home já tem o chat embutido). */
const HIDDEN_PATHS = ["/", "/auth", "/confirm"];

export const AlfredFloatingWidget: React.FC = () => {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [keyboardViewport, setKeyboardViewport] = useState<{ open: boolean; height: number; top: number }>({
    open: false,
    height: 0,
    top: 0,
  });

  const hidden = HIDDEN_PATHS.includes(location.pathname.replace(/\/+$/, "") || "/");

  // Abrir via evento global (launchers e atalhos existentes)
  useEffect(() => {
    if (hidden) return;
    const handler = () => setIsOpen(true);
    window.addEventListener("alfred:open", handler);
    return () => window.removeEventListener("alfred:open", handler);
  }, [hidden]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const viewport = window.visualViewport;
    const updateViewport = () => {
      const keyboardHeight = window.innerHeight - viewport.height - viewport.offsetTop;
      setKeyboardViewport({
        open: keyboardHeight > 120,
        height: Math.round(viewport.height),
        top: Math.round(viewport.offsetTop),
      });
    };
    updateViewport();
    viewport.addEventListener("resize", updateViewport);
    viewport.addEventListener("scroll", updateViewport);
    return () => {
      viewport.removeEventListener("resize", updateViewport);
      viewport.removeEventListener("scroll", updateViewport);
    };
  }, []);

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
          <WhaileAvatar size={96} className="drop-shadow-lg transition-transform duration-200 active:scale-90 sm:[&>svg]:h-28 sm:[&>svg]:w-28" />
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
          style={
            keyboardViewport.open
              ? { top: keyboardViewport.top, bottom: "auto", height: keyboardViewport.height, maxHeight: "none" }
              : undefined
          }
        >
          <div className="flex min-h-28 items-center justify-between px-3 py-2 border-b border-border bg-muted/40 shrink-0">
            <div className="flex min-w-0 items-center gap-2">
              <WhaileAvatar size={56} />
              <span className="text-sm font-semibold leading-tight text-foreground">
                Whaile, seu co-piloto financeiro
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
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

          <AlfredChatPanel variant="floating" onRequestOpen={() => setIsOpen(true)} />
        </div>
      )}
    </>
  );
};
