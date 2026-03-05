import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { toast } from 'sonner';

interface WalletOnboardingProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletOnboarding: React.FC<WalletOnboardingProps> = ({ open, onOpenChange }) => {
  const { connect, isConnecting } = useWalletConnection();

  const handleConnectWallet = async () => {
    const hasEthereum = typeof window !== 'undefined' && !!(window as any).ethereum;
    if (!hasEthereum) {
      toast.error('MetaMask não encontrado. Instale a extensão no seu navegador.', {
        duration: 5000,
        action: {
          label: 'Instalar',
          onClick: () => window.open('https://metamask.io/download/', '_blank'),
        },
      });
      return;
    }

    try {
      await connect();
      onOpenChange(false);
      toast.success('Carteira conectada com sucesso!');
    } catch (error: any) {
      console.error('[WalletOnboarding] Connect wallet error:', error);
      if (error?.code !== 4001) {
        toast.error('Erro ao conectar. Verifique se o MetaMask está desbloqueado.');
      }
    }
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
                  Conecte sua carteira MetaMask para controle total dos seus ativos.
                </p>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-3">
            <Button
              className="w-full"
              size="lg"
              onClick={handleConnectWallet}
              disabled={isConnecting}
            >
              {isConnecting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <span className="mr-2">🦊</span>}
              {isConnecting ? 'Conectando...' : 'Conectar MetaMask'}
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
