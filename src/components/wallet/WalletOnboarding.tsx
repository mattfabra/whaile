import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Copy, Eye, EyeOff, Check, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useLocalWallet } from '@/contexts/LocalWalletContext';
import { SecurityService } from '@/services/wallet/securityService';
import { toast } from 'sonner';

interface WalletOnboardingProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WalletOnboarding: React.FC<WalletOnboardingProps> = ({ open, onOpenChange }) => {
  const { createWallet } = useLocalWallet();
  const [step, setStep] = useState(1);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mnemonic, setMnemonic] = useState('');
  const [showMnemonic, setShowMnemonic] = useState(true);
  const [copiedMnemonic, setCopiedMnemonic] = useState(false);
  const [confirmedBackup, setConfirmedBackup] = useState(false);
  const [mnemonicConfirm, setMnemonicConfirm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState<'weak' | 'medium' | 'strong'>('weak');

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    const validation = SecurityService.validatePasswordStrength(value);
    setPasswordStrength(validation.strength);
  };

  const getPasswordStrengthColor = () => {
    switch (passwordStrength) {
      case 'weak': return 'bg-destructive';
      case 'medium': return 'bg-warning';
      case 'strong': return 'bg-success';
    }
  };

  const handleCreateWallet = async () => {
    if (password !== confirmPassword) {
      toast.error('As senhas não coincidem');
      return;
    }

    const validation = SecurityService.validatePasswordStrength(password);
    
    if (!validation.isValid) {
      toast.error('Senha fraca. Requisitos: ' + validation.issues.join(', '));
      return;
    }

    setIsCreating(true);
    try {
      const result = await createWallet(password);
      setMnemonic(result.mnemonic);
      setStep(2);
      toast.success('Wallet criada com sucesso!');
    } catch (error) {
      toast.error('Erro ao criar wallet');
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyMnemonic = () => {
    navigator.clipboard.writeText(mnemonic);
    setCopiedMnemonic(true);
    toast.success('Seed phrase copiada');
    setTimeout(() => setCopiedMnemonic(false), 2000);
  };

  // FASE 3: Auto-close on confirmation
  const handleConfirmBackup = () => {
    if (mnemonicConfirm.trim() === mnemonic.trim()) {
      console.log('✅ [WALLET ONBOARDING] Backup confirmado, fechando dialog');
      toast.success('Wallet configurada com sucesso!');
      
      // Reset states
      setStep(1);
      setPassword('');
      setConfirmPassword('');
      setMnemonic('');
      setMnemonicConfirm('');
      setConfirmedBackup(false);
      
      // FASE 3: Auto-close to trigger redirect in OnboardingFlow
      onOpenChange(false);
    } else {
      toast.error('A seed phrase não corresponde. Tente novamente.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">
            {step === 1 && 'Criar Wallet Automática'}
            {step === 2 && 'Backup da Seed Phrase'}
            {step === 3 && 'Confirmar Backup'}
          </DialogTitle>
        </DialogHeader>

        {step === 1 && (
          <div className="space-y-6">
            <Card className="p-6 bg-muted/50">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                <div className="space-y-2">
                  <h3 className="font-semibold">Wallet Não-Custodial</h3>
                  <p className="text-sm text-muted-foreground">
                    Sua wallet será criada automaticamente e armazenada de forma segura apenas no seu dispositivo. 
                    Você terá controle total das suas chaves privadas.
                  </p>
                </div>
              </div>
            </Card>

            <Alert>
              <ShieldCheck className="h-4 w-4" />
              <AlertDescription className="text-xs">
                <strong>Requisitos de senha forte:</strong>
                <ul className="mt-1 space-y-0.5">
                  <li>• Mínimo 12 caracteres</li>
                  <li>• Letras maiúsculas e minúsculas</li>
                  <li>• Números e caracteres especiais</li>
                </ul>
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Senha de Proteção</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Mínimo 12 caracteres"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value.trim())}
                  onPaste={(e) => {
                    e.preventDefault();
                    const pastedText = e.clipboardData.getData('text').trim();
                    handlePasswordChange(pastedText);
                  }}
                />
                {password && (
                  <div className="space-y-1">
                    <div className="flex gap-1 h-1">
                      <div className={`flex-1 rounded ${getPasswordStrengthColor()}`} />
                      <div className={`flex-1 rounded ${passwordStrength !== 'weak' ? getPasswordStrengthColor() : 'bg-muted'}`} />
                      <div className={`flex-1 rounded ${passwordStrength === 'strong' ? getPasswordStrengthColor() : 'bg-muted'}`} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Força: <span className="capitalize">{passwordStrength === 'weak' ? 'Fraca' : passwordStrength === 'medium' ? 'Média' : 'Forte'}</span>
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Senha</Label>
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
            </div>

            <Button 
              className="w-full" 
              onClick={handleCreateWallet}
              disabled={!password || !confirmPassword || isCreating}
            >
              {isCreating ? 'Criando...' : 'Criar Wallet'}
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <Card className="p-6 bg-destructive/10 border-destructive/20">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
                <div className="space-y-2">
                  <h3 className="font-semibold text-destructive">EXTREMAMENTE IMPORTANTE</h3>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• Nunca compartilhe sua seed phrase com ninguém</li>
                    <li>• Guarde-a em local seguro, de preferência offline</li>
                    <li>• Se perder a seed phrase, perderá acesso aos seus fundos</li>
                    <li>• Ninguém da WhAiLe pedirá sua seed phrase</li>
                  </ul>
                </div>
              </div>
            </Card>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Sua Seed Phrase (12 palavras)</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowMnemonic(!showMnemonic)}
                >
                  {showMnemonic ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>

              <Card className="p-4 bg-muted">
                <div className="grid grid-cols-3 gap-3">
                  {(showMnemonic ? mnemonic : '••••• ••••• ••••• ••••• ••••• ••••• ••••• ••••• ••••• ••••• ••••• •••••')
                    .split(' ')
                    .map((word, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground w-6">{i + 1}.</span>
                        <span className="font-mono">{word}</span>
                      </div>
                    ))}
                </div>
              </Card>

              <Button 
                variant="outline" 
                className="w-full gap-2" 
                onClick={handleCopyMnemonic}
              >
                {copiedMnemonic ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copiar Seed Phrase
                  </>
                )}
              </Button>
            </div>

            <div className="flex items-start gap-2">
              <Checkbox
                id="backup-confirm"
                checked={confirmedBackup}
                onCheckedChange={(checked) => setConfirmedBackup(checked as boolean)}
              />
              <Label htmlFor="backup-confirm" className="text-sm leading-relaxed cursor-pointer">
                Eu entendo que se perder minha seed phrase, perderei acesso permanente aos meus fundos. 
                Salvei minha seed phrase em local seguro.
              </Label>
            </div>

            <Button 
              className="w-full" 
              onClick={() => setStep(3)}
              disabled={!confirmedBackup}
            >
              Continuar
            </Button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <Card className="p-6 bg-muted/50">
              <p className="text-sm text-muted-foreground">
                Para garantir que você salvou corretamente, digite sua seed phrase no campo abaixo:
              </p>
            </Card>

            <div className="space-y-2">
              <Label htmlFor="mnemonic-confirm">Digite sua Seed Phrase</Label>
              <Input
                id="mnemonic-confirm"
                placeholder="Digite as 12 palavras separadas por espaço"
                value={mnemonicConfirm}
                onChange={(e) => setMnemonicConfirm(e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
                Voltar
              </Button>
              <Button className="flex-1" onClick={handleConfirmBackup}>
                Confirmar e Finalizar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
