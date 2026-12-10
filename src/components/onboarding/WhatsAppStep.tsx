import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MessageCircle, Phone, Loader2, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ensureSupabaseProfile } from "@/lib/auth/ensureSupabaseProfile";
import { toast } from "sonner";
import { buildAlfredWelcomeMessage } from "@/lib/whatsapp/welcomeMessage";
import { claimWhatsAppNumber } from "@/lib/whatsapp/claimWhatsAppNumber";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useLanguage } from "@/contexts/LanguageContext";

interface WhatsAppStepProps {
  onComplete: () => void;
  onSkip: () => void;
  displayName?: string | null;
}

function formatPhoneDisplay(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length <= 2) return `+${digits}`;
  if (digits.length <= 4) return `+${digits.slice(0, 2)} ${digits.slice(2)}`;
  if (digits.length <= 9) return `+${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4)}`;
  return `+${digits.slice(0, 2)} ${digits.slice(2, 4)} ${digits.slice(4, 9)}-${digits.slice(9, 13)}`;
}

function getRawDigits(formatted: string): string {
  return formatted.replace(/\D/g, "");
}

export const WhatsAppStep: React.FC<WhatsAppStepProps> = ({ onComplete, onSkip, displayName }) => {
  const { privyAddress, externalAccount } = useUnifiedWallet();
  const { t } = useLanguage();
  const [phone, setPhone] = useState("+55 ");
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = getRawDigits(e.target.value);
    if (raw.length <= 13) {
      setPhone(formatPhoneDisplay(raw));
    }
  };

  const isValidPhone = () => {
    const digits = getRawDigits(phone);
    return digits.length >= 10 && digits.length <= 13;
  };

  const handleConnect = async () => {
    console.log("🟢 [ONBOARDING] Botão Conectar WhatsApp clicado");

    if (!isValidPhone()) {
      toast.error("Número de telefone inválido");
      return;
    }

    setIsLoading(true);
    try {
      const rawPhone = getRawDigits(phone);
      let userId: string | null = null;
      let formattedPhone: string | null = null;

      try {
        const ensuredProfile = await ensureSupabaseProfile({ authMethod: "privy" });
        userId = ensuredProfile?.user_id ?? null;

        if (userId) {
          const activeWallet = privyAddress || externalAccount || null;
          if (activeWallet) {
            const { error: walletError } = await supabase
              .from("profiles")
              .update({ wallet_address: activeWallet } as any)
              .eq("user_id", userId);
            if (walletError) console.error("❌ [ONBOARDING] wallet update:", walletError);
          }

          const claimed = await claimWhatsAppNumber(userId, rawPhone);
          if (claimed.ok === false) {
            toast.error(claimed.message);
            return;
          }
          formattedPhone = claimed.phone;
        }
      } catch (profileErr) {
        console.error("⚠️ [ONBOARDING] Falha ao preparar sessão/perfil:", profileErr);
      }

      if (!formattedPhone) {
        toast.error("Não foi possível conectar o WhatsApp. Tente de novo.");
        return;
      }

      // Send verification message — don't block if it fails
      try {
        const { error: sendError } = await supabase.functions.invoke("send-whatsapp", {
          body: {
            phone: formattedPhone,
            message: buildAlfredWelcomeMessage(displayName),
            type: "verification",
            userId,
          },
        });

        if (sendError) {
          console.error("⚠️ [ONBOARDING] Edge function retornou erro:", sendError);
        }
      } catch (sendErr) {
        console.error("⚠️ [ONBOARDING] Edge function error (não bloqueante):", sendErr);
      }

      setIsConnected(true);
      toast.success("WhatsApp conectado!");
      setTimeout(onComplete, 1500);
    } catch (error) {
      console.error("WhatsApp connection error:", error);
      toast.error("Erro ao conectar WhatsApp. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="w-full max-w-md space-y-8 animate-fade-in text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-success/10 mx-auto">
            <CheckCircle className="h-10 w-10 text-success" />
          </div>
          <h2 className="text-2xl font-bold">WhatsApp Conectado!</h2>
          <p className="text-muted-foreground">
            A Whaile já te mandou a primeira mensagem no WhatsApp.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success/10 mb-4">
            <MessageCircle className="h-8 w-8 text-success" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t("wa.connectTitle")}
          </h1>
          <p className="text-muted-foreground text-lg">
            {t("nav.connectWhatsAppHint")}
          </p>
        </div>

        {/* Form */}
        <div className="space-y-6 bg-card p-8 rounded-2xl border shadow-lg">
          <div className="space-y-3">
            <Label htmlFor="phone" className="text-sm font-medium flex items-center gap-2">
              <Phone className="h-4 w-4" />
              {t("wa.numberLabel")}
            </Label>
            <Input
              id="phone"
              value={phone}
              onChange={handlePhoneChange}
              placeholder="+55 11 99999-9999"
              className="text-lg"
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              Formato: +55 DDD + número (ex: +55 11 99999-9999)
            </p>
          </div>

          <div className="space-y-3">
            <Button
              onClick={handleConnect}
              disabled={!isValidPhone() || isLoading}
              className="w-full h-12 text-lg bg-success hover:bg-green-700"
              size="lg"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin h-5 w-5 mr-2" />
                  Conectando...
                </>
              ) : (
                <>
                  <MessageCircle className="mr-2 h-5 w-5" />
                  {t("wa.connectCta")}
                </>
              )}
            </Button>

            <Button
              variant="ghost"
              onClick={onSkip}
              className="w-full text-muted-foreground"
              disabled={isLoading}
            >
              {t("wa.skip")}
            </Button>
          </div>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Você poderá conectar depois nas Configurações
        </p>
      </div>
    </div>
  );
};
