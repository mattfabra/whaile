import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Wallet, Mail, Sparkles } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { Loader2 } from "lucide-react";

interface AccountCreationStepProps {
  onComplete: (walletAddress: string) => void;
}

export const AccountCreationStep: React.FC<AccountCreationStepProps> = ({ onComplete }) => {
  const { ready, authenticated, user, login } = usePrivy();

  useEffect(() => {
    if (!authenticated || !user) return;

    const extractAddress = () => {
      const solanaAccount = user.linkedAccounts?.find(
        (a: any) => a.type === 'wallet' && a.chainType === 'solana'
      );
      if (solanaAccount && 'address' in solanaAccount) {
        const addr = (solanaAccount as any).address;
        if (addr && !addr.startsWith('0x')) {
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
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background via-background to-primary/5">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground animate-pulse">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Wallet className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Crie sua Conta WhAiLe
          </h1>
          <p className="text-muted-foreground text-lg">
            Crie sua carteira Whaile usando email ou Google. É rápido e gratuito.
          </p>
        </div>

        <div className="space-y-4 bg-card p-8 rounded-2xl border shadow-lg">
          <Button
            onClick={() => login()}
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
