import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Wallet, Mail, Sparkles } from "lucide-react";

interface AccountCreationStepProps {
  onComplete: (walletAddress: string) => void;
}

export const AccountCreationStep: React.FC<AccountCreationStepProps> = ({ onComplete }) => {
  const [hasTriggeredLogin, setHasTriggeredLogin] = useState(false);

  const handleLogin = () => {
    setHasTriggeredLogin(true);
    // Wallet system removed - placeholder
    console.log('Wallet system not available');
  };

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
            Sistema de wallet em manutenção.
          </p>
        </div>

        <div className="space-y-4 bg-card p-8 rounded-2xl border shadow-lg">
          <Button
            onClick={handleLogin}
            className="w-full h-14 text-lg gap-3"
            size="lg"
            disabled
          >
            <Mail className="h-5 w-5" />
            Criar com Email
          </Button>

          <p className="text-xs text-center text-muted-foreground mt-4">
            Sistema de wallet em manutenção.
          </p>
        </div>
      </div>
    </div>
  );
};
