import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';

interface WalletSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletSelector: React.FC<WalletSelectorProps> = ({
  open,
  onOpenChange
}) => {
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
            onClick={handleConnectExternal}
          >
            <span className="text-2xl">🔗</span>
            <div className="flex flex-col items-start">
              <span className="font-medium">Carteira Externa</span>
              <span className="text-xs text-muted-foreground">
                Conectar via Privy (Phantom, Solflare, etc.)
              </span>
            </div>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
