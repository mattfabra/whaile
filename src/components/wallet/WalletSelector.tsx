import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useLocalWallet } from '@/contexts/LocalWalletContext';
import { AlfredWalletDialog } from './AlfredWalletDialog';
import { WalletOnboarding } from './WalletOnboarding';
import { WalletUnlock } from './WalletUnlock';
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
  const { switchWalletType } = useUnifiedWallet();
  const { hasWallet, isLocked } = useLocalWallet();
  const [showAlfredDialog, setShowAlfredDialog] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);

  const handleWhAiLeWallet = async () => {
    if (!hasWallet) {
      // Não tem wallet: abrir onboarding
      setShowOnboarding(true);
      onOpenChange(false);
    } else if (isLocked) {
      // Tem wallet mas está bloqueada: abrir unlock
      setShowUnlock(true);
      onOpenChange(false);
    } else {
      // Tem wallet desbloqueada: trocar para ela
      try {
        await switchWalletType('whaile');
        toast.success('WhAiLe Wallet ativada!');
        onOpenChange(false);
      } catch (error) {
        console.error('Error switching to WhAiLe:', error);
        toast.error('Erro ao ativar WhAiLe Wallet');
      }
    }
  };

  const handleConnectExternal = async () => {
    setShowAlfredDialog(true);
  };

  const handleConfirmConnect = async () => {
    try {
      await connect();
      // Wait a bit for connection to complete
      setTimeout(async () => {
        await switchWalletType('external');
        toast.success('Carteira externa conectada!');
        onOpenChange(false);
      }, 500);
    } catch (error) {
      console.error('Error connecting external wallet:', error);
      toast.error('Erro ao conectar carteira externa');
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Gerenciar Carteiras</DialogTitle>
            <DialogDescription>
              Escolha uma carteira para conectar ao WhAiLe
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col gap-3 py-4">
            <Button
              variant="outline"
              className="justify-start gap-3 h-14"
              onClick={handleWhAiLeWallet}
              disabled={isConnecting}
            >
              <span className="text-2xl">🐳</span>
              <div className="flex flex-col items-start">
                <span className="font-medium">WhAiLe Wallet</span>
                <span className="text-xs text-muted-foreground">
                  {!hasWallet ? 'Criar nova carteira' : isLocked ? 'Desbloquear carteira' : 'Usar WhAiLe Wallet'}
                </span>
              </div>
            </Button>

            <Button
              variant="outline"
              className="justify-start gap-3 h-14"
              onClick={handleConnectExternal}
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

            <Button
              variant="outline"
              className="justify-start gap-3 h-14"
              disabled
            >
              <span className="text-2xl">💼</span>
              <div className="flex flex-col items-start">
                <span className="font-medium">Ledger</span>
                <span className="text-xs text-muted-foreground">
                  Em breve
                </span>
              </div>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlfredWalletDialog
        open={showAlfredDialog}
        onOpenChange={setShowAlfredDialog}
        type="switch-to-external"
        onConfirm={handleConfirmConnect}
      />

      <WalletOnboarding 
        open={showOnboarding} 
        onOpenChange={setShowOnboarding}
      />
      
      <WalletUnlock 
        open={showUnlock} 
        onOpenChange={setShowUnlock}
      />
    </>
  );
};
