import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';

interface UnlockModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const UnlockModal: React.FC<UnlockModalProps> = ({ open, onOpenChange }) => {
  const { unlock } = useUnifiedWallet();

  const handleUnlock = () => {
    unlock();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <div className="flex justify-center mb-2">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Lock className="h-6 w-6 text-primary" />
            </div>
          </div>
          <DialogTitle className="text-center">Sua carteira está bloqueada</DialogTitle>
          <DialogDescription className="text-center">
            Deseja desbloquear sua carteira Whaile?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex gap-2 sm:gap-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button className="flex-1" onClick={handleUnlock}>
            Desbloquear
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
