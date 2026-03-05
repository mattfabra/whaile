import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';
import { toast } from 'sonner';

interface WalletSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletSelector: React.FC<WalletSelectorProps> = ({
  open,
  onOpenChange
}) => {
  const { connect, isConnecting } = useWalletConnection();
  const { login: privyLogin } = usePrivyWallet();

  const handleCreateWallet = () => {
    privyLogin();
    onOpenChange(false);
  };

  const handleConnectMetaMask = async () => {
    const hasEthereum = typeof window !== 'undefined' && !!(window as any).ethereum;
    if (!hasEthereum) {
      toast.error('MetaMask não encontrado. Instale a extensão.');
      return;
    }
    try {
      await connect();
      toast.success('Carteira conectada!');
      onOpenChange(false);
    } catch (error) {
      console.error('Error connecting external wallet:', error);
      toast.error('Erro ao conectar carteira externa');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Conectar Carteira</DialogTitle>
          <DialogDescription>
            Escolha uma opção para conectar ao WhAiLe
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col gap-3 py-4">
          <Button
            variant="default"
            className="justify-start gap-3 h-14"
            onClick={handleCreateWallet}
          >
            <span className="text-2xl">🐳</span>
            <div className="flex flex-col items-start">
              <span className="font-medium">Criar WhAiLe Wallet</span>
              <span className="text-xs opacity-75">
                Email ou Google — rápido e fácil
              </span>
            </div>
          </Button>

          <Button
            variant="outline"
            className="justify-start gap-3 h-14"
            onClick={handleConnectMetaMask}
            disabled={isConnecting}
          >
            <span className="text-2xl">🦊</span>
            <div className="flex flex-col items-start">
              <span className="font-medium">MetaMask</span>
              <span className="text-xs text-muted-foreground">
                Conectar via extensão do navegador
              </span>
            </div>
          </Button>

          <Button
            variant="outline"
            className="justify-start gap-3 h-14"
            disabled
          >
            <span className="text-2xl">🔗</span>
            <div className="flex flex-col items-start">
              <span className="font-medium">WalletConnect</span>
              <span className="text-xs text-muted-foreground">
                Em breve
              </span>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
