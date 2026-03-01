import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Lock, Mail } from 'lucide-react';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';

interface WalletUnlockProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletUnlock: React.FC<WalletUnlockProps> = ({ open, onOpenChange }) => {
  const { unlockWallet, isLocked } = usePrivyWallet();

  // Auto-close when unlocked
  React.useEffect(() => {
    if (!isLocked && open) {
      onOpenChange(false);
    }
  }, [isLocked, open, onOpenChange]);

  const handleUnlock = async () => {
    await unlockWallet();
    // Privy will open its own login modal
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Desbloquear WhAiLe Wallet
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Card className="p-6 bg-muted/50">
            <div className="space-y-2 text-center">
              <p className="text-sm text-muted-foreground">
                Faça login novamente para acessar sua WhAiLe Wallet
              </p>
            </div>
          </Card>

          <Button 
            className="w-full" 
            size="lg"
            onClick={handleUnlock}
          >
            <Mail className="h-4 w-4 mr-2" />
            Desbloquear com Email / Google
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
