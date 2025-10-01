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

export const TwoFactorManagement: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const [setupDialogOpen, setSetupDialogOpen] = useState(false);
  const [isDisabling, setIsDisabling] = useState(false);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const is2FAEnabled = profile?.two_factor_enabled || false;

  const handleDisable2FA = async () => {
    if (!confirm('Tem certeza que deseja desativar a autenticação de dois fatores? Isso tornará sua conta menos segura.')) {
      return;
    }

    setIsDisabling(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { error } = await supabase.functions.invoke('two-factor-auth', {
        body: { action: 'disable' },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      toast.success('2FA desativado com sucesso');
      await refreshProfile();
    } catch (error: any) {
      console.error('Error disabling 2FA:', error);
      toast.error('Erro ao desativar 2FA');
    } finally {
      setIsDisabling(false);
    }
  };

  const handleRegenerateBackupCodes = async () => {
    if (!confirm('Isso irá invalidar todos os códigos de backup antigos. Continuar?')) {
      return;
    }

    setIsRegenerating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { data, error } = await supabase.functions.invoke('two-factor-auth', {
        body: { action: 'regenerate_backup_codes' },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      setBackupCodes(data.backupCodes);
      setShowBackupCodes(true);
      toast.success('Novos códigos de backup gerados!');
    } catch (error: any) {
      console.error('Error regenerating backup codes:', error);
      toast.error('Erro ao gerar novos códigos');
    } finally {
      setIsRegenerating(false);
    }
  };

  const copyBackupCodes = () => {
    if (backupCodes.length > 0) {
      navigator.clipboard.writeText(backupCodes.join('\n'));
      toast.success('Códigos copiados!');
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
                  <ShieldCheck className="h-5 w-5 text-green-500" />
                ) : (
                  <Shield className="h-5 w-5 text-muted-foreground" />
                )}
                Autenticação de Dois Fatores
              </CardTitle>
              <CardDescription>
                Adicione uma camada extra de segurança à sua conta
              </CardDescription>
            </div>
            <Badge variant={is2FAEnabled ? 'default' : 'secondary'}>
              {is2FAEnabled ? 'Ativado' : 'Desativado'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {is2FAEnabled
                ? 'Sua conta está protegida com 2FA. Use seu aplicativo autenticador para fazer login.'
                : 'Recomendamos fortemente ativar o 2FA para maior segurança da sua conta e fundos.'}
            </AlertDescription>
          </Alert>

          {!is2FAEnabled ? (
            <Button onClick={() => setSetupDialogOpen(true)} className="w-full">
              <Shield className="mr-2 h-4 w-4" />
              Ativar 2FA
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
                Gerar Novos Códigos de Backup
              </Button>

              <Button
                onClick={handleDisable2FA}
                variant="destructive"
                className="w-full"
                disabled={isDisabling}
              >
                <ShieldOff className="mr-2 h-4 w-4" />
                {isDisabling ? 'Desativando...' : 'Desativar 2FA'}
              </Button>
            </div>
          )}

          {showBackupCodes && backupCodes.length > 0 && (
            <Card className="bg-muted">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">Novos Códigos de Backup</h4>
                  <Button size="sm" variant="ghost" onClick={copyBackupCodes}>
                    Copiar Todos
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
                    Guarde estes códigos em um local seguro! Eles substituíram os antigos.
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
