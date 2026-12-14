import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlfredChatPanel } from "@/components/alfred/AlfredChatPanel";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { SHOW_WHAILE_MASCOT } from "@/lib/theme/mascot";
import { MessageCircle } from "lucide-react";
import { useBankerUnreadBadge } from "@/hooks/useBankerAgent";
import { FinancialAgentToggle } from "@/components/alfred/FinancialAgentToggle";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { readUserMemory, subscribeUserMemory } from "@/services/alfred/userMemoryService";
import {
  readFinancialAgentEnabled,
  subscribeFinancialAgent,
} from "@/services/banker/financialAgentPref";

/** Rotas onde a bolha não deve aparecer (Home já tem o chat embutido). */
const HIDDEN_PATHS = ["/", "/auth", "/confirm"];

export const AlfredFloatingWidget: React.FC = () => {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useLanguage();
  const { user } = useAuth();
  const { address } = useUnifiedWallet();
  const bankerOwner = user?.id ? `user:${user.id}` : address ? `wallet:${address}` : null;
  const financialAgentOn = React.useSyncExternalStore(
    subscribeFinancialAgent,
    () => readFinancialAgentEnabled(bankerOwner),
    () => true,
  );
  const bankerUnread = useBankerUnreadBadge(bankerOwner);
  const preferences = React.useSyncExternalStore(subscribeUserMemory, () => readUserMemory(user?.id));

  const hidden = HIDDEN_PATHS.includes(location.pathname.replace(/\/+$/, "") || "/");

  useEffect(() => {
    if (hidden) return;
    const handler = () => setIsOpen(true);
    window.addEventListener("alfred:open", handler);
    return () => window.removeEventListener("alfred:open", handler);
  }, [hidden]);

  useEffect(() => {
    if (hidden || !isOpen) {
      document.documentElement.classList.remove("whaile-floating-chat-open");
      return;
    }
    document.documentElement.classList.add("whaile-floating-chat-open");
    return () => document.documentElement.classList.remove("whaile-floating-chat-open");
  }, [hidden, isOpen]);

  if (hidden) return null;

  return (
    <div className="whaile-floating-chat">
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          aria-label={t("chat.openAria")}
          className={cn(
            "fixed right-1 z-50 h-24 w-24 overflow-visible rounded-none border-0 bg-transparent p-0 shadow-none hover:bg-transparent focus-visible:ring-offset-0 sm:right-3 sm:h-28 sm:w-28",
            "bottom-[calc(0.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(0.75rem+env(safe-area-inset-bottom))]",
          )}
        >
          <span className="relative inline-flex">
            {SHOW_WHAILE_MASCOT ? (
              <WhaileAvatar
                size={96}
                interactive={preferences.eyeTracking !== false}
                className="drop-shadow-lg transition-transform duration-200 active:scale-90 sm:[&>svg]:h-28 sm:[&>svg]:w-28"
              />
            ) : (
              <span className="home-glass-pill flex h-14 w-14 items-center justify-center shadow-lg">
                <MessageCircle className="h-6 w-6" />
              </span>
            )}
            {financialAgentOn && bankerUnread > 0 && (
              <span className="absolute right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-semibold leading-none text-white shadow">
                {bankerUnread > 9 ? "9+" : bankerUnread}
              </span>
            )}
          </span>
        </Button>
      )}

      {isOpen && (
        <>
          <button
            type="button"
            aria-label={t("chat.close")}
            className="agentic-chat-backdrop agentic-chat-backdrop-product fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div
            className={cn(
              "agentic-chat-sheet agentic-chat-sheet-half agentic-sheet-motion fixed z-50 flex flex-col overflow-hidden rounded-[28px] border border-white/10",
              "right-3 left-3 sm:left-auto",
              "bottom-[calc(0.75rem+env(safe-area-inset-bottom))]",
              "sm:right-4 sm:bottom-4 sm:w-[380px]",
              "h-[min(70vh,560px)]",
            )}
            role="dialog"
            aria-label="Chat da whaile"
          >
            <div className="flex shrink-0 flex-col px-3 pt-2">
              <div className="flex items-center justify-center pb-1 pt-1" aria-hidden="true">
                <span className="agentic-sheet-handle h-1 w-10 rounded-full" />
              </div>
              <div className="flex min-w-0 items-center justify-between gap-2 pb-2">
                <div className="flex min-w-0 items-center gap-2">
                  {SHOW_WHAILE_MASCOT ? (
                    <WhaileAvatar size={56} interactive={preferences.eyeTracking !== false} />
                  ) : null}
                  <FinancialAgentToggle owner={bankerOwner} />
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 shrink-0 rounded-full text-foreground/80"
                  onClick={() => setIsOpen(false)}
                  aria-label={t("common.close")}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 flex-col px-1 pb-2">
              <AlfredChatPanel variant="floating" onRequestOpen={() => setIsOpen(true)} />
            </div>
            <p className="px-3 pb-2 text-center text-[10px] leading-normal text-muted-foreground/80">
              {t("briefing.disclaimer")}
            </p>
          </div>
        </>
      )}
    </div>
  );
};
