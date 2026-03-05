import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock } from 'lucide-react';

interface WalletUnlockProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletUnlock: React.FC<WalletUnlockProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Desbloquear Wallet
          </DialogTitle>
        </DialogHeader>
        <Alert>
          <AlertDescription>
            Para desbloquear, conecte sua carteira MetaMask usando o botão "Connect Wallet".
          </AlertDescription>
        </Alert>
      </DialogContent>
    </Dialog>
  );
};
