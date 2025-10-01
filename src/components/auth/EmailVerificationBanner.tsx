import React, { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Mail, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const EmailVerificationBanner: React.FC = () => {
  const { profile } = useAuth();
  const [isResending, setIsResending] = useState(false);
  const [justResent, setJustResent] = useState(false);

  // Don't show banner if email is verified or if profile not loaded
  if (!profile || profile.email_verified) {
    return null;
  }

  const handleResendEmail = async () => {
    setIsResending(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const { error } = await supabase.functions.invoke('email-verification', {
        body: { action: 'resend_verification' },
      });

      if (error) throw error;

      toast.success('Email de verificação enviado! Verifique sua caixa de entrada.');
      setJustResent(true);
      
      // Reset the "just resent" state after 60 seconds
      setTimeout(() => setJustResent(false), 60000);
    } catch (error: any) {
      console.error('Error resending verification email:', error);
      toast.error('Erro ao enviar email. Tente novamente mais tarde.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Alert className="mb-4 border-yellow-500/50 bg-yellow-500/10">
      <AlertCircle className="h-4 w-4 text-yellow-600" />
      <AlertDescription className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1">
          <Mail className="h-4 w-4" />
          <span className="text-sm">
            Verifique seu email para ativar todos os recursos da plataforma
          </span>
        </div>
        <Button
          onClick={handleResendEmail}
          disabled={isResending || justResent}
          variant="outline"
          size="sm"
        >
          {isResending ? 'Enviando...' : justResent ? 'Email enviado!' : 'Reenviar Email'}
        </Button>
      </AlertDescription>
    </Alert>
  );
};
