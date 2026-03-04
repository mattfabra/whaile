import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ShieldCheck, Mail, Loader2, Link } from 'lucide-react';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { toast } from 'sonner';

interface WalletOnboardingProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletOnboarding: React.FC<WalletOnboardingProps> = ({ open, onOpenChange }) => {
  const { createWallet, hasWallet } = usePrivyWallet();
  const { connect, isConnecting } = useWalletConnection();
  const [isCreating, setIsCreating] = useState(false);

  React.useEffect(() => {
    if (hasWallet && open) {
      onOpenChange(false);
      setIsCreating(false);
    }
  }, [hasWallet, open, onOpenChange]);

  const handleCreateWallet = async () => {
    try {
      setIsCreating(true);
      await createWallet();
    } catch (error) {
      console.error('[WalletOnboarding] Error creating wallet:', error);
      toast.error('Erro ao criar wallet. Verifique sua conexão e tente novamente.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleConnectWallet = async () => {
    try {
      await connect();
      onOpenChange(false);
    } catch (error) {
      console.error('[WalletOnboarding] Error connecting external wallet:', error);
      toast.error('Erro ao conectar carteira externa.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Criar WhAiLe Wallet</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Card className="p-6 bg-muted/50">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-primary mt-0.5" />
              <div className="space-y-2">
                <h3 className="font-semibold">Wallet Segura & Não-Custodial</h3>
                <p className="text-sm text-muted-foreground">
                  Sua WhAiLe Wallet será criada automaticamente com segurança de nível institucional.
                  Você mantém controle total dos seus ativos — ninguém mais pode acessar seus fundos.
                </p>
              </div>
            </div>
          </Card>

          <Alert>
            <Mail className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>Como funciona:</strong>
              <ul className="mt-1 space-y-0.5">
                <li>• Faça login com email ou Google</li>
                <li>• Sua wallet é criada automaticamente</li>
                <li>• Chaves protegidas por criptografia MPC</li>
                <li>• Sem seed phrase para perder — recuperação segura</li>
              </ul>
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              className="w-full"
              size="lg"
              onClick={handleCreateWallet}
              disabled={isCreating || isConnecting}
            >
              {isCreating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Mail className="h-4 w-4 mr-2" />}
              {isCreating ? 'Iniciando...' : 'Create Wallet'}
            </Button>

            <Button
              className="w-full"
              size="lg"
              variant="outline"
              onClick={handleConnectWallet}
              disabled={isCreating || isConnecting}
            >
              {isConnecting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Link className="h-4 w-4 mr-2" />}
              Connect Wallet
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

