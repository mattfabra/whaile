import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Shield, ShieldCheck, ShieldOff, RefreshCw, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { TwoFactorSetup } from './TwoFactorSetup';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';

export const TwoFactorManagement: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const [setupDialogOpen, setSetupDialogOpen] = useState(false);
  const [isDisabling, setIsDisabling] = useState(false);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const is2FAEnabled = profile?.two_factor_enabled || false;

  const handleDisable2FA = async () => {
    if (!confirm(t('tfa.disableConfirm'))) {
      return;
    }

    setIsDisabling(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { error } = await supabase.functions.invoke('two-factor-auth', {
        body: { action: 'disable' },
      });

      if (error) throw error;

      toast.success(t('tfa.disabledSuccess'));
      await refreshProfile();
    } catch (error: any) {
      console.error('Error disabling 2FA:', error);
      toast.error(t('tfa.disableError'));
    } finally {
      setIsDisabling(false);
    }
  };

  const handleRegenerateBackupCodes = async () => {
    if (!confirm(t('tfa.regenConfirm'))) {
      return;
    }

    setIsRegenerating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { data, error } = await supabase.functions.invoke('two-factor-auth', {
        body: { action: 'regenerate_backup_codes' },
      });

      if (error) throw error;

      setBackupCodes(data.backupCodes);
      setShowBackupCodes(true);
      toast.success(t('tfa.regenSuccess'));
    } catch (error: any) {
      console.error('Error regenerating backup codes:', error);
      toast.error(t('tfa.regenError'));
    } finally {
      setIsRegenerating(false);
    }
  };

  const copyBackupCodes = () => {
    if (backupCodes.length > 0) {
      navigator.clipboard.writeText(backupCodes.join('\n'));
      toast.success(t('tfa.codesCopiedShort'));
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                {is2FAEnabled ? (
                  <ShieldCheck className="h-5 w-5 text-success" />
                ) : (
                  <Shield className="h-5 w-5 text-muted-foreground" />
                )}
                {t('tfa.mgmtTitle')}
              </CardTitle>
              <CardDescription>
                {t('tfa.setupDesc')}
              </CardDescription>
            </div>
            <Badge variant={is2FAEnabled ? 'default' : 'secondary'}>
              {is2FAEnabled ? t('tfa.mgmtEnabled') : t('tfa.mgmtDisabled')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {is2FAEnabled
                ? t('tfa.mgmtProtected')
                : t('tfa.mgmtRecommend')}
            </AlertDescription>
          </Alert>

          {!is2FAEnabled ? (
            <Button onClick={() => setSetupDialogOpen(true)} className="w-full">
              <Shield className="mr-2 h-4 w-4" />
              {t('tfa.enableCta')}
            </Button>
          ) : (
            <div className="space-y-2">
              <Button
                onClick={handleRegenerateBackupCodes}
                variant="outline"
                className="w-full"
                disabled={isRegenerating}
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${isRegenerating ? 'animate-spin' : ''}`} />
                {t('tfa.regenBackup')}
              </Button>

              <Button
                onClick={handleDisable2FA}
                variant="destructive"
                className="w-full"
                disabled={isDisabling}
              >
                <ShieldOff className="mr-2 h-4 w-4" />
                {isDisabling ? t('tfa.disabling') : t('tfa.disableCta')}
              </Button>
            </div>
          )}

          {showBackupCodes && backupCodes.length > 0 && (
            <Card className="bg-muted">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">{t('tfa.newBackupCodes')}</h4>
                  <Button size="sm" variant="ghost" onClick={copyBackupCodes}>
                    {t('tfa.copyAll')}
                  </Button>
                </div>
                
                <div className="grid grid-cols-2 gap-2 p-3 bg-background rounded-md">
                  {backupCodes.map((code, index) => (
                    <code key={index} className="text-xs font-mono">
                      {code}
                    </code>
                  ))}
                </div>

                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-xs">
                    {t('tfa.newBackupWarn')}
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      <TwoFactorSetup
        open={setupDialogOpen}
        onOpenChange={setSetupDialogOpen}
        onComplete={refreshProfile}
      />
    </>
  );
};
