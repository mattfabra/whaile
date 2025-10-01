import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { Shield, Copy, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface TwoFactorSetupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onComplete?: () => void;
}

export const TwoFactorSetup: React.FC<TwoFactorSetupProps> = ({ open, onOpenChange, onComplete }) => {
  const [step, setStep] = useState<'generate' | 'verify' | 'backup'>('generate');
  const [secret, setSecret] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open && step === 'generate') {
      generateSecret();
    }
  }, [open]);

  const generateSecret = async () => {
    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { data, error } = await supabase.functions.invoke('two-factor-auth', {
        body: { action: 'setup' },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      setSecret(data.secret);
      setQrCodeUrl(data.qrCodeUrl);
      setBackupCodes(data.backupCodes);
    } catch (error: any) {
      console.error('Error generating 2FA secret:', error);
      toast.error('Erro ao gerar código 2FA');
    } finally {
      setIsLoading(false);
    }
  };

  const verifyCode = async () => {
    if (!verificationCode || verificationCode.length !== 6) {
      toast.error('Código deve ter 6 dígitos');
      return;
    }

    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { data, error } = await supabase.functions.invoke('two-factor-auth', {
        body: {
          action: 'verify',
          code: verificationCode,
          secret,
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      if (data.valid) {
        toast.success('2FA ativado com sucesso!');
        setStep('backup');
      } else {
        toast.error('Código inválido. Tente novamente.');
      }
    } catch (error: any) {
      console.error('Error verifying code:', error);
      toast.error('Erro ao verificar código');
    } finally {
      setIsLoading(false);
    }
  };

  const copyBackupCodes = () => {
    navigator.clipboard.writeText(backupCodes.join('\n'));
    toast.success('Códigos de backup copiados!');
  };

  const handleComplete = () => {
    onOpenChange(false);
    onComplete?.();
    // Reset state
    setTimeout(() => {
      setStep('generate');
      setSecret('');
      setQrCodeUrl('');
      setBackupCodes([]);
      setVerificationCode('');
    }, 300);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Configurar Autenticação de Dois Fatores
          </DialogTitle>
          <DialogDescription>
            Adicione uma camada extra de segurança à sua conta
          </DialogDescription>
        </DialogHeader>

        {step === 'generate' && (
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Use um aplicativo autenticador como Google Authenticator, Authy ou Microsoft Authenticator
              </AlertDescription>
            </Alert>

            {qrCodeUrl && (
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="text-center space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Escaneie o QR code com seu aplicativo autenticador:
                    </p>
                    
                    {/* QR Code using external service */}
                    <div className="flex justify-center">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrCodeUrl)}`}
                        alt="QR Code"
                        className="border-4 border-primary/20 rounded-lg"
                      />
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Ou digite manualmente:
                      </p>
                      <div className="flex items-center gap-2 p-2 bg-muted rounded-md">
                        <code className="text-xs flex-1 break-all">{secret}</code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            navigator.clipboard.writeText(secret);
                            toast.success('Código copiado!');
                          }}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Button
              onClick={() => setStep('verify')}
              className="w-full"
              disabled={!qrCodeUrl}
            >
              Continuar
            </Button>
          </div>
        )}

        {step === 'verify' && (
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Digite o código de 6 dígitos do seu aplicativo autenticador
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label htmlFor="verification-code">Código de Verificação</Label>
              <Input
                id="verification-code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="000000"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                className="text-center text-2xl tracking-widest"
              />
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setStep('generate')}
                className="flex-1"
              >
                Voltar
              </Button>
              <Button
                onClick={verifyCode}
                disabled={isLoading || verificationCode.length !== 6}
                className="flex-1"
              >
                {isLoading ? 'Verificando...' : 'Verificar'}
              </Button>
            </div>
          </div>
        )}

        {step === 'backup' && (
          <div className="space-y-4">
            <Alert>
              <CheckCircle className="h-4 w-4 text-green-500" />
              <AlertDescription>
                2FA ativado com sucesso! Guarde seus códigos de backup em um local seguro.
              </AlertDescription>
            </Alert>

            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">Códigos de Backup</h4>
                  <Button size="sm" variant="ghost" onClick={copyBackupCodes}>
                    <Copy className="h-3 w-3 mr-1" />
                    Copiar
                  </Button>
                </div>
                
                <div className="grid grid-cols-2 gap-2 p-3 bg-muted rounded-md">
                  {backupCodes.map((code, index) => (
                    <code key={index} className="text-xs font-mono">
                      {code}
                    </code>
                  ))}
                </div>

                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    Cada código de backup pode ser usado apenas uma vez. Guarde-os em um local seguro!
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            <Button onClick={handleComplete} className="w-full">
              Concluir
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
