import React from "react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  hydrateFinancialAgentFromProfile,
  readFinancialAgentEnabled,
  setFinancialAgentEnabled,
  setWhatsAppAlertsConsent,
  subscribeFinancialAgent,
} from "@/services/banker/financialAgentPref";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * Toggle ao lado do mascote: liga/desliga avisos da whaile (app + WhatsApp com consentimento).
 */
export const FinancialAgentToggle = React.memo(function FinancialAgentToggle({
  owner,
  className,
}: {
  owner?: string | null;
  className?: string;
}) {
  const { t } = useLanguage();
  const { profile, refreshProfile } = useAuth();
  const [consentOpen, setConsentOpen] = React.useState(false);
  const enabled = React.useSyncExternalStore(
    subscribeFinancialAgent,
    () => readFinancialAgentEnabled(owner),
    () => true,
  );

  React.useEffect(() => {
    if (!owner) return;
    const server = (profile as { financial_agent_enabled?: boolean } | null)
      ?.financial_agent_enabled;
    hydrateFinancialAgentFromProfile(owner, server ?? null);
  }, [owner, profile]);

  if (!owner) return null;

  const hasWa = !!(profile as { whatsapp_number?: string } | null)?.whatsapp_number;
  const consentAt = (profile as { whatsapp_messages_consent_at?: string | null } | null)
    ?.whatsapp_messages_consent_at;
  const optedOut = !!(profile as { whatsapp_messages_opted_out_at?: string | null } | null)
    ?.whatsapp_messages_opted_out_at;
  const waConsentOk = !!consentAt && !optedOut;

  const turnOn = async () => {
    if (hasWa && !waConsentOk) {
      setConsentOpen(true);
      return;
    }
    await setFinancialAgentEnabled(owner, true);
    await refreshProfile?.(owner);
    if (hasWa && waConsentOk) toast.success(t("agent.enabledBoth"));
    else if (!hasWa) toast.message(t("agent.connectWaOffer"));
    else toast.success(t("agent.enabledAppOnly"));
  };

  const turnOff = async () => {
    await setFinancialAgentEnabled(owner, false);
    await refreshProfile?.(owner);
  };

  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={t("agent.toggleAria")}
        onClick={() => {
          void (enabled ? turnOff() : turnOn());
        }}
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

      <Dialog open={consentOpen} onOpenChange={setConsentOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("agent.consentTitle")}</DialogTitle>
            <DialogDescription>{t("agent.consentBody")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              type="button"
              onClick={async () => {
                await setWhatsAppAlertsConsent(owner, true);
                await setFinancialAgentEnabled(owner, true);
                await refreshProfile?.(owner);
                setConsentOpen(false);
                toast.success(t("agent.enabledBoth"));
              }}
            >
              {t("agent.consentAccept")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await setFinancialAgentEnabled(owner, true);
                setConsentOpen(false);
                toast.success(t("agent.enabledAppOnly"));
              }}
            >
              {t("agent.consentDecline")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
});
