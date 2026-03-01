import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';
import { toast } from 'sonner';

interface WalletRecoveryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletRecovery: React.FC<WalletRecoveryProps> = ({ open, onOpenChange }) => {
  const { recoverWallet } = usePrivyWallet();
  const [mnemonic, setMnemonic] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isRecovering, setIsRecovering] = useState(false);

  const handleRecover = async () => {
    if (newPassword !== confirmPassword) {
      toast.error('As senhas não coincidem');
      return;
    }

    if (newPassword.length < 12) {
      toast.error('A senha deve ter no mínimo 12 caracteres');
      return;
    }

    const words = mnemonic.trim().split(/\s+/);
    if (words.length !== 12) {
      toast.error('A seed phrase deve ter exatamente 12 palavras');
      return;
    }

    setIsRecovering(true);
    try {
      await recoverWallet(mnemonic.trim(), newPassword);
      toast.success('Wallet recuperada com sucesso!');
      onOpenChange(false);
      setMnemonic('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error('Erro ao recuperar wallet. Verifique sua seed phrase.');
    } finally {
      setIsRecovering(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Recuperar Wallet
          </DialogTitle>
          <DialogDescription>
            Digite sua seed phrase de 12 palavras para recuperar o acesso à sua wallet
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <Card className="p-4 bg-destructive/10 border-destructive/20">
            <p className="text-sm text-muted-foreground">
              Esta opção deve ser usada apenas se você esqueceu sua senha. 
              Você precisará criar uma nova senha.
            </p>
          </Card>

          <div className="space-y-2">
            <Label htmlFor="mnemonic">Seed Phrase (12 palavras)</Label>
            <Input
              id="mnemonic"
              placeholder="Digite as 12 palavras separadas por espaço"
              value={mnemonic}
              onChange={(e) => setMnemonic(e.target.value)}
              className="font-mono text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="newPassword">Nova Senha (mínimo 12 caracteres)</Label>
            <Input
              id="newPassword"
              type="password"
              placeholder="Digite sua nova senha"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value.trim())}
              onPaste={(e) => {
                e.preventDefault();
                const pastedText = e.clipboardData.getData('text').trim();
                setNewPassword(pastedText);
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="Digite a senha novamente"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value.trim())}
              onPaste={(e) => {
                e.preventDefault();
                const pastedText = e.clipboardData.getData('text').trim();
                setConfirmPassword(pastedText);
              }}
            />
          </div>

          <Button 
            className="w-full" 
            onClick={handleRecover}
            disabled={!mnemonic || !newPassword || !confirmPassword || isRecovering}
          >
            {isRecovering ? 'Recuperando...' : 'Recuperar Wallet'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
