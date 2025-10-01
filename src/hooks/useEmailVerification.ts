import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export const useEmailVerification = () => {
  const { user, profile, refreshProfile } = useAuth();

  useEffect(() => {
    if (!user || !profile) return;

    // Listen for auth state changes (email verification)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // When user verifies email, this event is triggered
        if (event === 'USER_UPDATED' && session?.user.email_confirmed_at) {
          console.log('Email verified event detected');
          
          // Update profile to mark email as verified
          const { error: updateError } = await supabase
            .from('profiles')
            .update({ email_verified: true })
            .eq('user_id', user.id);

          if (updateError) {
            console.error('Error updating email verification status:', updateError);
          }

          // Send welcome email
          try {
            await supabase.functions.invoke('email-verification', {
              body: {
                action: 'send_welcome',
                email: session.user.email,
                userName: profile.display_name,
              },
            });
            console.log('Welcome email sent');
          } catch (error) {
            console.error('Error sending welcome email:', error);
          }

          // Refresh profile to get updated data
          await refreshProfile();
          
          toast.success('Email verificado com sucesso! Bem-vindo ao WhAiLe DEX! 🎉');
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [user, profile, refreshProfile]);
};
