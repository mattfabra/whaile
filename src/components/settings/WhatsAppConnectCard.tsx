import React, { useEffect, useState } from "react";
// React namespace used for useEffect below when profile hydrates agent pref.
import { MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import { ensureSupabaseProfile } from "@/lib/auth/ensureSupabaseProfile";
import { buildAlfredWelcomeMessage } from "@/lib/whatsapp/welcomeMessage";
import { disconnectWhatsAppEverywhere } from "@/lib/whatsapp/disconnectWhatsApp";
import { claimWhatsAppNumber } from "@/lib/whatsapp/claimWhatsAppNumber";
import { registerActiveWallet } from "@/lib/wallet/registerActiveWallet";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  hydrateFinancialAgentFromProfile,
  setFinancialAgentEnabled,
  setWhatsAppAlertsConsent,
} from "@/services/banker/financialAgentPref";

interface WhatsAppConnectCardProps {
  /** When false, renders the content without the Card chrome (for dialogs). */
  withCard?: boolean;
  onConnected?: () => void;
}

export const WhatsAppConnectCard: React.FC<WhatsAppConnectCardProps> = ({
  withCard = true,
  onConnected,
}) => {
  const { user, profile, refreshProfile } = useAuth();
  const { address, isAuthenticated, privyAddress, externalAccount } = useUnifiedWallet();
  const { t } = useLanguage();

  const [whatsappInput, setWhatsappInput] = useState("");
  const [whatsappSaved, setWhatsappSaved] = useState<string | null>(null);
  const [savingWhatsApp, setSavingWhatsApp] = useState(false);

  useEffect(() => {
    const savedWa = profile?.whatsapp_number || null;
    setWhatsappSaved(savedWa);
    if (!savedWa) setWhatsappInput("");
  }, [profile]);

  const whatsappDigits = whatsappInput.replace(/\D/g, "");
  const canConnect = whatsappDigits.length >= 10;

  const prepareSession = async (): Promise<string | null> => {
    const ensuredProfile = await ensureSupabaseProfile({ authMethod: "privy" });
    const userId = ensuredProfile?.user_id ?? user?.id ?? null;
    if (!userId) return null;

    const activeWallet = address || privyAddress || externalAccount || null;
    if (activeWallet) {
      // Vincula (e, no modo estrito do servidor, comprova) a carteira antes de
      // reaproveitar a identidade ligada a ela.
      await registerActiveWallet(userId, activeWallet);
      try {
        await supabase.rpc("claim_identity" as any, {
          _email: null,
          _wallet: activeWallet,
        });
      } catch (error) {
        console.warn("[WhatsAppConnectCard] claim_identity:", error);
      }
    }

    return userId;
  };

  const handleConnectWhatsApp = async () => {
    setSavingWhatsApp(true);
    try {
      let userId: string | null = null;
      try {
        userId = await prepareSession();
      } catch (error) {
        console.error("[WhatsAppConnectCard] Erro ao preparar sessão do Supabase:", error);
        toast.error(isAuthenticated ? t("wa.sessionError") : t("wa.notAuthenticated"));
        return;
      }

      if (!userId) {
        toast.error(isAuthenticated ? t("wa.sessionError") : t("wa.notAuthenticated"));
        return;
      }

      // Um número por usuário. Consentimento de avisos é separado (Termos/chat).
      const claimed = await claimWhatsAppNumber(userId, whatsappDigits);
      if (claimed.ok === false) {
        toast.error(claimed.message);
        return;
      }

      try {
        await supabase.functions.invoke("send-whatsapp", {
          body: {
            phone: claimed.phone,
            message: buildAlfredWelcomeMessage(profile?.display_name || profile?.username),
            type: "verification",
            userId,
          },
        });
      } catch (sendErr) {
        console.error("[WhatsAppConnectCard] Envio da mensagem falhou (não bloqueante):", sendErr);
      }

      setWhatsappSaved(claimed.phone);
      setWhatsappInput("");
      await refreshProfile(userId);
      toast.success(t("wa.connectedSuccess"));
      onConnected?.();
    } catch (error) {
      console.error("[WhatsAppConnectCard] Erro ao conectar:", error);
      toast.error(t("wa.connectError"));
    } finally {
      setSavingWhatsApp(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    setSavingWhatsApp(true);
    try {
      const userId = await prepareSession();
      if (!userId) {
        toast.error(t("wa.identifyError"));
        return;
      }

      await disconnectWhatsAppEverywhere(userId, whatsappSaved);

      setWhatsappSaved(null);
      setWhatsappInput("");
      await refreshProfile(userId);
      toast.success(t("wa.disconnectedSuccess"));
    } catch {
      toast.error(t("wa.disconnectError"));
    } finally {
      setSavingWhatsApp(false);
    }
  };

  const consentAt = (profile as { whatsapp_messages_consent_at?: string | null } | null)
    ?.whatsapp_messages_consent_at;
  const optedOutAt = (profile as { whatsapp_messages_opted_out_at?: string | null } | null)
    ?.whatsapp_messages_opted_out_at;
  const alertsOn = !!consentAt && !optedOutAt;
  const agentOn = (profile as { financial_agent_enabled?: boolean } | null)?.financial_agent_enabled !== false;

  useEffect(() => {
    if (!user?.id) return;
    const enabled = (profile as { financial_agent_enabled?: boolean } | null)?.financial_agent_enabled;
    hydrateFinancialAgentFromProfile(user.id, enabled ?? null);
  }, [user?.id, profile]);

  const body = whatsappSaved ? (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm">
        <Phone className="h-4 w-4 text-muted-foreground" />
        <span className="font-medium">+{whatsappSaved}</span>
      </div>
      <div className="rounded-lg border border-border/60 p-3 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="wa-alerts" className="text-sm font-medium leading-snug">
            {t("agent.waAlertsToggle")}
          </Label>
          <Switch
            id="wa-alerts"
            checked={alertsOn && agentOn}
            onCheckedChange={async (on) => {
              if (!user?.id) return;
              try {
                if (on) {
                  await setWhatsAppAlertsConsent(user.id, true);
                  await setFinancialAgentEnabled(user.id, true);
                } else {
                  await setWhatsAppAlertsConsent(user.id, false);
                }
                await refreshProfile(user.id);
                toast.success(on ? t("agent.enabledBoth") : t("agent.waPaused"));
              } catch {
                toast.error(t("wa.connectError"));
              }
            }}
          />
        </div>
        <p className="text-[11px] text-muted-foreground leading-snug">{t("agent.consentBody")}</p>
        {!!optedOutAt && !alertsOn && (
          <p className="text-[11px] text-amber-600 dark:text-amber-400">{t("agent.waPaused")}</p>
        )}
      </div>
      <Button
        variant="outline"
        onClick={handleDisconnectWhatsApp}
        disabled={savingWhatsApp}
        className="w-full"
      >
        {savingWhatsApp ? t("wa.disconnecting") : t("wa.disconnectCta")}
      </Button>
    </div>
  ) : (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="whatsapp">{t("wa.numberWithArea")}</Label>
        <Input
          id="whatsapp"
          inputMode="tel"
          placeholder={t("wa.phonePlaceholder")}
          value={whatsappInput}
          onChange={(e) => setWhatsappInput(e.target.value)}
        />
      </div>
      <Button
        onClick={handleConnectWhatsApp}
        disabled={!canConnect || savingWhatsApp}
        className="w-full"
      >
        {savingWhatsApp ? t("wa.connecting") : t("wa.connectCta")}
      </Button>
    </div>
  );

  if (!withCard) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{t("wa.connectHint")}</p>
        {body}
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <MessageCircle className="h-4 w-4" />
          {t("wa.connectTitle")}
        </CardTitle>
        <CardDescription>{t("wa.connectHint")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">{body}</CardContent>
    </Card>
  );
};
