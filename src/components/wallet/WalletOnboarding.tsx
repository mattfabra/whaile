import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ShieldCheck, Plus, Wallet } from 'lucide-react';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';

interface WalletOnboardingProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletOnboarding: React.FC<WalletOnboardingProps> = ({ open, onOpenChange }) => {
  const { login: privyLogin } = usePrivyWallet();

  const handleCreateWallet = () => {
    privyLogin();
    onOpenChange(false);
  };

  const handleConnectExternal = () => {
    privyLogin();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Conectar Carteira</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <Card className="p-5 bg-muted/50">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-primary mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-semibold">Segura & Non-Custodial</h3>
                <p className="text-sm text-muted-foreground">
                  Crie uma Wallet WhAiLe ou conecte sua carteira externa para controle total dos seus ativos.
                </p>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-3">
            <Button
              className="w-full h-14 justify-start gap-3"
              size="lg"
              onClick={handleCreateWallet}
            >
              <span className="text-xl">🐳</span>
              <div className="flex flex-col items-start">
                <span className="font-medium">Criar WhAiLe Wallet</span>
                <span className="text-xs opacity-75">Email ou Google — rápido e fácil</span>
              </div>
            </Button>

            <Button
              variant="outline"
              className="w-full h-14 justify-start gap-3"
              size="lg"
              onClick={handleConnectExternal}
            >
              <span className="text-xl">🔗</span>
              <div className="flex flex-col items-start">
                <span className="font-medium">Carteira Externa</span>
                <span className="text-xs text-muted-foreground">Conectar via Privy (Phantom, Solflare, etc.)</span>
              </div>
            </Button>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Ao continuar, você concorda com os Termos de Uso e Política de Privacidade.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
