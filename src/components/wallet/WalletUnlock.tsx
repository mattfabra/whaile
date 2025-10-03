import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Lock } from 'lucide-react';
import { useLocalWallet } from '@/contexts/LocalWalletContext';

interface WalletUnlockProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletUnlock: React.FC<WalletUnlockProps> = ({ open, onOpenChange }) => {
  const { unlockWallet } = useLocalWallet();
  const [password, setPassword] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);

  const handleUnlock = async () => {
    setIsUnlocking(true);
    try {
      await unlockWallet(password);
      onOpenChange(false);
      setPassword('');
    } catch (error) {
      // Error is already handled by the context
    } finally {
      setIsUnlocking(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Desbloquear Wallet
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <Card className="p-6 bg-muted/50 text-center">
            <p className="text-sm text-muted-foreground">
              Digite sua senha para acessar sua wallet
            </p>
          </Card>

          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              placeholder="Digite sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
            />
          </div>

          <Button 
            className="w-full" 
            onClick={handleUnlock}
            disabled={!password || isUnlocking}
          >
            {isUnlocking ? 'Desbloqueando...' : 'Desbloquear'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
