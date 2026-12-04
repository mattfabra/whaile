import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Mail, Sparkles } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { WhaileLoading } from "@/components/whaile/WhaileLoading";
import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { toast } from "sonner";
import { TERMS_VERSION, stashPendingTermsAcceptance } from "@/lib/legal/termsAcceptance";

interface AccountCreationStepProps {
  onComplete: (walletAddress: string) => void;
  /** Cadastro iniciado no WhatsApp: abre a tela de e-mail do Privy assim que os termos forem aceitos. */
  autoLogin?: boolean;
}


export const AccountCreationStep: React.FC<AccountCreationStepProps> = ({ onComplete, autoLogin }) => {
  const { ready, authenticated, user, login } = usePrivy();
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  // Default on: quem entra já autoriza avisos; ainda pode desmarcar ou responder "parar".
  const [whatsappConsent, setWhatsappConsent] = useState(true);
  const [autoOpened, setAutoOpened] = useState(false);

  const persistAcceptanceAndLogin = () => {
    if (!acceptedTerms) {
      toast.error("Você precisa aceitar os Termos de Uso e a Política de Privacidade para continuar");
      return;
    }
    stashPendingTermsAcceptance(whatsappConsent);
    login();
  };

  // Vindo do WhatsApp: assim que o usuário aceita os termos, o Privy abre sozinho.
  useEffect(() => {
    if (!autoLogin || !ready || authenticated || autoOpened) return;
    if (!acceptedTerms) return;
    setAutoOpened(true);
    stashPendingTermsAcceptance(whatsappConsent);
    login();
  }, [autoLogin, ready, authenticated, acceptedTerms, whatsappConsent, autoOpened, login]);




  useEffect(() => {
    if (!authenticated || !user) return;

    const extractAddress = () => {
      const solanaAccount = user.linkedAccounts?.find(
        (a: any) => a.type === "wallet" && a.chainType === "solana"
      );
      if (solanaAccount && "address" in solanaAccount) {
        const addr = (solanaAccount as any).address;
        if (addr && !addr.startsWith("0x")) {
          onComplete(addr);
          return;
        }
      }
      // Retry — wallet may not be ready yet
      setTimeout(extractAddress, 2000);
    };

    extractAddress();
  }, [authenticated, user, onComplete]);

  if (!ready) {
    return (
      <WhaileLoading variant="screen" text="Carregando..." />
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center mb-4">
            <WhaileAvatar size={72} interactive title="whaile" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Crie sua conta whaile
          </h1>
          <p className="text-muted-foreground text-lg">
            Sua carteira whaile é criada automaticamente com email ou Google. Rápido e gratuito.
          </p>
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
              Li e aceito os{" "}
              <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
                Termos de Uso
              </a>{" "}
              (versão {TERMS_VERSION}) e a{" "}
              <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">
                Política de Privacidade
              </a>{" "}
              da whaile. Entendo que a whaile não é banco nem corretora e que investir em cripto envolve risco de perda.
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
              <span className="font-semibold text-foreground">Autorizo a whaile a me enviar mensagens no WhatsApp</span>
              {" "}
              com avisos da carteira, resumos e informações educativas. Isso não é recomendação de investimento.
              Posso cancelar a qualquer momento respondendo <span className="font-semibold">parar</span>.
            </label>
          </div>

          <Button
            onClick={persistAcceptanceAndLogin}
            disabled={!acceptedTerms}
            className="w-full h-14 text-lg gap-3"
            size="lg"
          >
            <Mail className="h-5 w-5" />
            Criar com Email
          </Button>

          <div className="flex items-center gap-2 justify-center text-xs text-muted-foreground mt-4">
            <Sparkles className="h-3 w-3" />
            <span>Sua carteira é criada automaticamente</span>
          </div>
        </div>
      </div>
    </div>
  );
};
