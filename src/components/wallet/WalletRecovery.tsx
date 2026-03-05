import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

interface WalletRecoveryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletRecovery: React.FC<WalletRecoveryProps> = ({ open, onOpenChange }) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Recuperar Wallet
          </DialogTitle>
          <DialogDescription>
            A recuperação de wallet é gerenciada diretamente pelo MetaMask.
          </DialogDescription>
        </DialogHeader>
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Para recuperar sua carteira, utilize a opção de importação de seed phrase diretamente na extensão MetaMask.
          </AlertDescription>
        </Alert>
      </DialogContent>
    </Dialog>
  );
};
