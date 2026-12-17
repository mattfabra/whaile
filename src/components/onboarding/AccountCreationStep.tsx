import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Mail, Sparkles } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { WhaileLoading } from "@/components/whaile/WhaileLoading";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { SHOW_WHAILE_MASCOT } from "@/lib/theme/mascot";
import { toast } from "sonner";
import { TERMS_VERSION, stashPendingTermsAcceptance } from "@/lib/legal/termsAcceptance";
import { markPendingLocaleChoice, writeStoredLocale, type AppLocale } from "@/lib/i18n/locale";
import { translate } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

interface AccountCreationStepProps {
  onComplete: (walletAddress: string) => void;
  /** Cadastro iniciado no WhatsApp: abre a tela de e-mail do Privy assim que os termos forem aceitos. */
  autoLogin?: boolean;
}

export const AccountCreationStep: React.FC<AccountCreationStepProps> = ({ onComplete, autoLogin }) => {
  const { ready, authenticated, user, login } = usePrivy();
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  // Opt-in explícito: só quem marca o checkbox autoriza avisos do banker.
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [locale, setLocale] = useState<AppLocale | null>(null);
  const [autoOpened, setAutoOpened] = useState(false);

  const t = (key: Parameters<typeof translate>[1]) => translate(locale || "pt", key);

  const persistAcceptanceAndLogin = () => {
    if (!acceptedTerms) {
      toast.error(t("onboarding.needTerms"));
      return;
    }
    if (!locale) {
      toast.error(t("onboarding.needLanguage"));
      return;
    }
    writeStoredLocale(locale);
    // Kept through sign-in: the app applies it and saves it to the account.
    markPendingLocaleChoice(locale);
    stashPendingTermsAcceptance(whatsappConsent, locale);
    login();
  };

  // Vindo do WhatsApp: assim que o usuário aceita termos + idioma, o Privy abre sozinho.
  useEffect(() => {
    if (!autoLogin || !ready || authenticated || autoOpened) return;
    if (!acceptedTerms || !locale) return;
    setAutoOpened(true);
    writeStoredLocale(locale);
    // Kept through sign-in: the app applies it and saves it to the account.
    markPendingLocaleChoice(locale);
    stashPendingTermsAcceptance(whatsappConsent, locale);
    login();
  }, [autoLogin, ready, authenticated, acceptedTerms, whatsappConsent, locale, autoOpened, login]);

  useEffect(() => {
    if (!authenticated || !user) return;

    const extractAddress = () => {
      const solanaAccount = user.linkedAccounts?.find(
        (a: any) => a.type === "wallet" && a.chainType === "solana",
      );
      if (solanaAccount && "address" in solanaAccount) {
        const addr = (solanaAccount as any).address;
        if (addr && !addr.startsWith("0x")) {
          onComplete(addr);
          return;
        }
      }
      setTimeout(extractAddress, 2000);
    };

    extractAddress();
  }, [authenticated, user, onComplete]);

  if (!ready) {
    return <WhaileLoading variant="screen" text={locale === "en" ? "Loading..." : "Carregando..."} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
        <div className="text-center space-y-3">
          {SHOW_WHAILE_MASCOT ? (
            <div className="inline-flex items-center justify-center mb-4">
              <WhaileAvatar size={72} interactive title="whaile" />
            </div>
          ) : null}
          <h1 className="text-3xl font-bold tracking-tight">{t("onboarding.createTitle")}</h1>
          <p className="text-muted-foreground text-lg">{t("onboarding.createSubtitle")}</p>
        </div>

        <div className="space-y-4 bg-card p-8 rounded-2xl border shadow-lg">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/40 border border-border min-h-[44px]">
            <Checkbox
              id="accept-terms"
              checked={acceptedTerms}
              onCheckedChange={(v) => setAcceptedTerms(v === true)}
              className="mt-0.5"
            />
            <label htmlFor="accept-terms" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
              {locale === "en" ? (
                <>
                  I have read and accept Whaile’s{" "}
                  <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
                    {t("onboarding.termsLink")}
                  </a>{" "}
                  (version {TERMS_VERSION}) and{" "}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
                    {t("onboarding.privacyLink")}
                  </a>
                  . I understand Whaile is not a bank or brokerage and that crypto investing involves risk of loss.
                </>
              ) : (
                <>
                  Li e aceito os{" "}
                  <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
                    {t("onboarding.termsLink")}
                  </a>{" "}
                  (versão {TERMS_VERSION}) e a{" "}
                  <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
                    {t("onboarding.privacyLink")}
                  </a>{" "}
                  da whaile. Entendo que a whaile não é banco nem corretora e que investir em cripto envolve risco de perda.
                </>
              )}
            </label>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-xl bg-primary/10 border-2 border-primary/40 min-h-[44px]">
            <Checkbox
              id="whatsapp-consent"
              checked={whatsappConsent}
              onCheckedChange={(v) => setWhatsappConsent(v === true)}
              className="mt-0.5"
            />
            <label htmlFor="whatsapp-consent" className="text-sm text-foreground leading-relaxed cursor-pointer">
              <span className="font-semibold text-foreground">{t("onboarding.waConsentTitle")}</span>{" "}
              {t("onboarding.waConsentBody")}
            </label>
          </div>

          {/* Language — after terms/consent, required before account creation */}
          <div className="space-y-2 pt-1">
            <p className="text-sm font-semibold text-foreground">{t("lang.chooseTitle")}</p>
            <p className="text-xs text-muted-foreground">{t("lang.chooseSubtitle")}</p>
            <div className="grid grid-cols-2 gap-2">
              {(["pt", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className={cn(
                    "h-11 rounded-xl border text-sm font-medium transition-colors",
                    locale === code
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-muted/40",
                  )}
                >
                  {code === "pt" ? t("lang.pt") : t("lang.en")}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={persistAcceptanceAndLogin}
            disabled={!acceptedTerms || !locale}
            className="w-full h-14 text-lg gap-3"
            size="lg"
          >
            <Mail className="h-5 w-5" />
            {t("onboarding.createEmail")}
          </Button>

          <div className="flex items-center gap-2 justify-center text-xs text-muted-foreground mt-4">
            <Sparkles className="h-3 w-3" />
            <span>{t("onboarding.walletAuto")}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
