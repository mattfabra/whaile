import React from "react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  readFinancialAgentEnabled,
  setFinancialAgentEnabled,
  subscribeFinancialAgent,
} from "@/services/banker/financialAgentPref";

/**
 * Toggle compacto ao lado do mascote: liga/desliga o banker no app.
 * Não abre drawer; não mexe no consentimento de WhatsApp.
 */
export const FinancialAgentToggle = React.memo(function FinancialAgentToggle({
  owner,
  className,
}: {
  owner?: string | null;
  className?: string;
}) {
  const { t } = useLanguage();
  const enabled = React.useSyncExternalStore(
    subscribeFinancialAgent,
    () => readFinancialAgentEnabled(owner),
    () => true,
  );

  if (!owner) return null;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={t("agent.toggleAria")}
      onClick={() => setFinancialAgentEnabled(owner, !enabled)}
      className={cn(
        "inline-flex h-9 max-w-[11.5rem] items-center gap-2 rounded-full border px-2.5 text-left transition-colors",
        enabled
          ? "border-primary/40 bg-primary/10 text-foreground"
          : "border-border bg-muted/40 text-muted-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative h-4 w-7 shrink-0 rounded-full transition-colors",
          enabled ? "bg-primary" : "bg-muted-foreground/40",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-3 w-3 rounded-full bg-background shadow transition-transform",
            enabled ? "left-3.5" : "left-0.5",
          )}
        />
      </span>
      <span className="min-w-0 truncate text-[11px] font-medium leading-tight">
        {enabled ? t("agent.on") : t("agent.off")}
      </span>
    </button>
  );
});
