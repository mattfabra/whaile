import React, { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Mail, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';

export const EmailVerificationBanner: React.FC = () => {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const [isResending, setIsResending] = useState(false);
  const [justResent, setJustResent] = useState(false);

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

      toast.success(t('email.resentToast'));
      setJustResent(true);
      setTimeout(() => setJustResent(false), 60000);
    } catch (error: any) {
      console.error('Error resending verification email:', error);
      toast.error(t('email.resendError'));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Alert className="mb-4 border-warning/50 bg-warning/10">
      <AlertCircle className="h-4 w-4 text-warning" />
      <AlertDescription className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-1">
          <Mail className="h-4 w-4" />
          <span className="text-sm">
            {t('email.verifyBanner')}
          </span>
        </div>
        <Button
          onClick={handleResendEmail}
          disabled={isResending || justResent}
          variant="outline"
          size="sm"
        >
          {isResending ? t('email.sending') : justResent ? t('email.sent') : t('email.resend')}
        </Button>
      </AlertDescription>
    </Alert>
  );
};
