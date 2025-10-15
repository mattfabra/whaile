import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock, Eye, EyeOff, AlertTriangle, Clock } from 'lucide-react';
import { useLocalWallet } from '@/contexts/LocalWalletContext';
import { SecurityService } from '@/services/wallet/securityService';
import { WalletRecovery } from './WalletRecovery';

interface WalletUnlockProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletUnlock: React.FC<WalletUnlockProps> = ({ open, onOpenChange }) => {
  const { unlockWallet } = useLocalWallet();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [remainingAttempts, setRemainingAttempts] = useState(5);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutEndsAt, setLockoutEndsAt] = useState<number | null>(null);
  const [requiresSeedPhrase, setRequiresSeedPhrase] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (open) {
      checkSecurityStatus();
    }
  }, [open]);

  useEffect(() => {
    if (lockoutEndsAt) {
      const timer = setInterval(() => {
        const remaining = lockoutEndsAt - Date.now();
        if (remaining <= 0) {
          checkSecurityStatus();
        }
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [lockoutEndsAt]);

  const checkSecurityStatus = async () => {
    const status = await SecurityService.getSecurityStatus();
    setRemainingAttempts(status.remainingAttempts);
    setIsLocked(status.isLocked);
    setLockoutEndsAt(status.lockoutEndsAt);
    setRequiresSeedPhrase(status.requiresSeedPhrase);
  };

  const getLockoutMessage = (): string => {
    if (!lockoutEndsAt) return '';
    const remaining = Math.ceil((lockoutEndsAt - Date.now()) / 1000);
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleUnlock = async () => {
    setIsUnlocking(true);
    setErrorMessage('');
    
    try {
      await unlockWallet(password);
      onOpenChange(false);
      setPassword('');
      setErrorMessage('');
    } catch (error) {
      await checkSecurityStatus();
      setErrorMessage('Senha incorreta. Tente novamente.');
      setPassword('');
    } finally {
      setIsUnlocking(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Desbloquear Wallet
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {requiresSeedPhrase ? (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Limite de tentativas excedido. Por segurança, você precisa recuperar sua wallet usando a seed phrase.
                </AlertDescription>
              </Alert>
            ) : isLocked ? (
              <Alert variant="destructive">
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  Muitas tentativas falhas. Tente novamente em: <strong>{getLockoutMessage()}</strong>
                </AlertDescription>
              </Alert>
            ) : (
              <Card className="p-6 bg-muted/50">
                <div className="space-y-2 text-center">
                  <p className="text-sm text-muted-foreground">
                    Digite sua senha para acessar sua wallet
                  </p>
                  {remainingAttempts < 5 && (
                    <p className="text-xs text-warning flex items-center justify-center gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      {remainingAttempts} {remainingAttempts === 1 ? 'tentativa restante' : 'tentativas restantes'}
                    </p>
                  )}
                </div>
              </Card>
            )}

            {errorMessage && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Digite sua senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value.trim())}
                  onKeyDown={(e) => e.key === 'Enter' && !isLocked && !requiresSeedPhrase && handleUnlock()}
                  onPaste={(e) => {
                    e.preventDefault();
                    const pastedText = e.clipboardData.getData('text').trim();
                    setPassword(pastedText);
                  }}
                  disabled={isLocked || requiresSeedPhrase}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLocked || requiresSeedPhrase}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <Button 
                className="w-full" 
                onClick={handleUnlock}
                disabled={!password || isUnlocking || isLocked || requiresSeedPhrase}
              >
                {isUnlocking ? 'Desbloqueando...' : 'Desbloquear'}
              </Button>

              <Button
                variant="ghost"
                className="w-full text-sm"
                onClick={() => {
                  setShowRecovery(true);
                  onOpenChange(false);
                }}
              >
                Esqueci minha senha (Recuperar com Seed Phrase)
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <WalletRecovery 
        open={showRecovery} 
        onOpenChange={(open) => {
          setShowRecovery(open);
          if (!open) onOpenChange(true);
        }}
      />
    </>
  );
};
