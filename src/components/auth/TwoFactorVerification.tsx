import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { Shield, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';

interface TwoFactorVerificationProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const TwoFactorVerification: React.FC<TwoFactorVerificationProps> = ({
  open,
  onOpenChange,
  onSuccess,
}) => {
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [useBackupCode, setUseBackupCode] = useState(false);

  const verifyCode = async () => {
    if (!code || (useBackupCode ? code.length < 8 : code.length !== 6)) {
      toast.error(useBackupCode ? t('tfa.enterValidBackup') : t('tfa.codeSixDigits'));
      return;
    }

    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { data, error } = await supabase.functions.invoke('two-factor-auth', {
        body: {
          action: 'validate',
          code: useBackupCode ? code.toUpperCase() : code,
        },
      });

      if (error) throw error;

      if (data.valid) {
        toast.success(t('tfa.codeVerified'));
        onSuccess();
        onOpenChange(false);
        setCode('');
      } else {
        toast.error(t('tfa.invalidCode'));
      }
    } catch (error: any) {
      console.error('Error verifying 2FA code:', error);
      toast.error(t('tfa.verifyError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading) {
      verifyCode();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            {t('tfa.verifyTitle')}
          </DialogTitle>
          <DialogDescription>
            {t('tfa.verifyDesc')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {useBackupCode
                ? t('tfa.enterBackup')
                : t('tfa.enterGoogleAuth')}
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="2fa-code">
              {useBackupCode ? t('tfa.backupCodeLabel') : t('tfa.verificationCode')}
            </Label>
            <Input
              id="2fa-code"
              type="text"
              inputMode={useBackupCode ? 'text' : 'numeric'}
              pattern={useBackupCode ? undefined : '[0-9]*'}
              maxLength={useBackupCode ? 19 : 6}
              placeholder={useBackupCode ? 'XXXX-XXXX-XXXX-XXXX' : '000000'}
              value={code}
              onChange={(e) => {
                const value = e.target.value;
                if (useBackupCode) {
                  setCode(value.toUpperCase());
                } else {
                  setCode(value.replace(/\D/g, ''));
                }
              }}
              onKeyPress={handleKeyPress}
              className={`text-center tracking-widest ${useBackupCode ? 'text-sm' : 'text-2xl'}`}
              autoFocus
            />
          </div>

          <Button
            onClick={verifyCode}
            disabled={isLoading || (useBackupCode ? code.length < 8 : code.length !== 6)}
            className="w-full"
          >
            {isLoading ? t('tfa.verifying') : t('tfa.verify')}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setUseBackupCode(!useBackupCode);
              setCode('');
            }}
            className="w-full"
          >
            {useBackupCode ? t('tfa.useAuthenticatorCode') : t('tfa.useBackupCode')}
          </Button>

          <p className="text-xs text-center text-muted-foreground">
            {t('tfa.lostAccess')}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
