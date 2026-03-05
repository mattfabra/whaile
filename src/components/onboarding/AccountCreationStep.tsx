import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Wallet, Mail, Sparkles } from "lucide-react";
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";

interface AccountCreationStepProps {
  onComplete: (walletAddress: string) => void;
}

export const AccountCreationStep: React.FC<AccountCreationStepProps> = ({ onComplete }) => {
  const { login, isAuthenticated, address, isReady } = usePrivyWallet();
  const [hasTriggeredLogin, setHasTriggeredLogin] = useState(false);

  // Auto-advance when Privy auth completes and wallet is ready
  useEffect(() => {
    if (isAuthenticated && address && hasTriggeredLogin) {
      console.log('✅ [ONBOARDING] Privy auth complete, wallet:', address);
      const timer = setTimeout(() => onComplete(address), 1500);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, address, hasTriggeredLogin, onComplete]);

  const handleLogin = () => {
    setHasTriggeredLogin(true);
    login();
  };

  const truncateAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  // Show success state
  if (isAuthenticated && address && hasTriggeredLogin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background via-background to-primary/5">
        <div className="w-full max-w-md space-y-8 animate-fade-in">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
              <Sparkles className="h-8 w-8 text-primary animate-pulse" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              Conta Criada! 🎉
            </h1>
            <p className="text-muted-foreground text-lg">
              Sua WhAiLe Wallet foi criada automaticamente
            </p>
          </div>
          <div className="bg-card p-6 rounded-2xl border shadow-lg text-center space-y-4">
            <div className="flex items-center justify-center gap-2 text-primary font-mono text-lg">
              <Wallet className="h-5 w-5" />
              {truncateAddress(address)}
            </div>
            <div className="flex items-center justify-center gap-2">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary" />
              <span className="text-sm text-muted-foreground">Preparando próximo passo...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="w-full max-w-md space-y-8 animate-fade-in">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Wallet className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Crie sua Conta WhAiLe
          </h1>
          <p className="text-muted-foreground text-lg">
            Para começar a usar a DEX, crie sua conta e receba sua WhAiLe Wallet automaticamente.
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-4 bg-card p-8 rounded-2xl border shadow-lg">
          <Button
            onClick={handleLogin}
            className="w-full h-14 text-lg gap-3"
            size="lg"
            disabled={!isReady}
          >
            <Mail className="h-5 w-5" />
            Criar com Email
          </Button>

          <Button
            onClick={handleLogin}
            variant="outline"
            className="w-full h-14 text-lg gap-3"
            size="lg"
            disabled={!isReady}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Criar com Google
          </Button>

          <p className="text-xs text-center text-muted-foreground mt-4">
            Ao criar sua conta, uma carteira segura (WhAiLe Wallet) será gerada automaticamente para você.
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground">
          Você poderá conectar wallets externas depois
        </p>
      </div>
    </div>
  );
};
