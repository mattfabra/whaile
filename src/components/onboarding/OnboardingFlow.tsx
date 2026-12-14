import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageCircle, Sparkles } from 'lucide-react';
import { useOnboarding } from '@/hooks/useOnboarding';
import { cn } from '@/lib/utils';
import { PersonalizationStep } from './PersonalizationStep';
import { AccountCreationStep } from './AccountCreationStep';
import { WhatsAppStep } from './WhatsAppStep';
import { supabase } from '@/integrations/supabase/client';
import { ensureSupabaseUser } from '@/lib/auth/ensureSupabaseProfile';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  getWhatsAppInviteToken,
  peekWhatsAppInvite,
  completeWhatsAppInvite,
  type WhatsAppInviteSession,
} from '@/lib/onboarding/whatsappInvite';
import {
  consumePendingTermsAcceptance,
  profileLegalFieldsFromAcceptance,
} from '@/lib/legal/termsAcceptance';
import { readStoredLocale } from '@/lib/i18n/locale';
import { translate } from '@/lib/i18n/messages';

interface OnboardingFlowProps {
  onComplete: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const { state } = useOnboarding();

  // Flow simplificado: accountCreation personalization whatsapp done
  // (Questionário inicial do Whaile removido a pedido do produto.)
  const [showAccountCreation, setShowAccountCreation] = useState(true);
  const [showPersonalization, setShowPersonalization] = useState(false);
  const [showWhatsApp, setShowWhatsApp] = useState(false);
  const [isCreatingProfile, setIsCreatingProfile] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);

  // Cadastro iniciado pelo WhatsApp (link ?wa=TOKEN enviado pelo Whaile)
  const [waToken] = useState<string | null>(() => getWhatsAppInviteToken());
  const [waSession, setWaSession] = useState<WhatsAppInviteSession | null>(null);

  useEffect(() => {
    if (!waToken) return;
    let cancelled = false;
    peekWhatsAppInvite(waToken).then((session) => {
      if (!cancelled && session) setWaSession(session);
    });
    return () => {
      cancelled = true;
    };
  }, [waToken]);

  // Vincula o número do WhatsApp ao perfil recém-criado e finaliza
  const finishWithWhatsAppInvite = async (userId: string) => {
    if (!waToken) return false;
    const linked = await completeWhatsAppInvite(waToken, userId);
    if (!linked) return false;
    await refreshProfile(userId);
    toast.success(translate(readStoredLocale() || 'pt', 'onboarding.waAccountCreated'));
    onComplete();
    return true;
  };


  // After Privy account created look up prior profile by wallet; if found, restore and skip personalization
  const handleAccountCreated = async (address: string) => {
    console.log('✅ [ONBOARDING] Conta criada, wallet:', address);
    setWalletAddress(address);

    try {
      // Check whether a previous profile exists for this Privy wallet (deterministic per email)
      const { data: priorProfile } = await supabase
        .rpc('get_public_profile_by_wallet', { p_wallet_address: address })
        .maybeSingle();

      if (priorProfile?.display_name) {
        console.log('♻️ [ONBOARDING] Perfil anterior encontrado, restaurando...', priorProfile);
        setProfileName(priorProfile.display_name);
        setIsCreatingProfile(true);
        const user = await ensureSupabaseUser();
        if (user) {
          const acceptance = consumePendingTermsAcceptance();
          const legal = profileLegalFieldsFromAcceptance(acceptance);
          const language = acceptance?.preferredLanguage === 'en' ? 'en' : 'pt';
          await supabase
            .from('profiles')
            .upsert({
              user_id: user.id,
              username: priorProfile.display_name,
              display_name: priorProfile.display_name,
              avatar_url: priorProfile.avatar_url,
              auth_method: 'privy',
              wallet_address: address,
              ...legal,
              preferences: {
                emoji: priorProfile.avatar_url,
                onboardingCompleted: true,
                language,
              },
            } as any, { onConflict: 'user_id' });
          await refreshProfile(user.id);
        }
        localStorage.setItem('onboardingCompleted', 'true');
        localStorage.setItem('whAileUsername', priorProfile.display_name);
        setIsCreatingProfile(false);
        if (user && (await finishWithWhatsAppInvite(user.id))) return;
        // Jump straight to WhatsApp step (or complete if you prefer)
        setShowAccountCreation(false);
        setShowWhatsApp(true);
        return;

      }
    } catch (e) {
      console.warn('[ONBOARDING] Falha ao buscar perfil anterior:', e);
    }

    setShowAccountCreation(false);
    setShowPersonalization(true);
  };

  // After personalization save profile & show WhatsApp step
  const handlePersonalizationComplete = async (username: string, selectedEmoji: string) => {
    setIsCreatingProfile(true);
    try {
      console.log('📝 [ONBOARDING] Salvando perfil:', { username, selectedEmoji, walletAddress });

      setProfileName(username);
      const user = await ensureSupabaseUser();
      
      if (!user) {
        throw new Error(translate(readStoredLocale() || 'pt', 'onboarding.sessionError'));
      }

      const acceptance = consumePendingTermsAcceptance();
      const legal = profileLegalFieldsFromAcceptance(acceptance);
      const language = acceptance?.preferredLanguage === 'en' ? 'en' : 'pt';
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          username: username,
          display_name: username,
          avatar_url: selectedEmoji,
          auth_method: 'privy',
          wallet_address: walletAddress,
          ...legal,
          preferences: {
            emoji: selectedEmoji,
            userProfile: state.userProfile,
            onboardingCompleted: true,
            onboardingAnswers: state.answers,
            language,
          }
        }, { onConflict: 'user_id' });

      if (profileError) {
        console.error('❌ [ONBOARDING] Erro ao salvar perfil:', {
          message: profileError.message,
          code: (profileError as any).code,
          details: (profileError as any).details,
          hint: (profileError as any).hint,
        });
        toast.error(
          translate(readStoredLocale() || 'pt', 'onboarding.profileSaveError').replace(
            '{message}',
            profileError.message,
          ),
        );
        return; // Do NOT mark onboarding complete if save failed
      }

      // Sync AuthContext with the saved profile
      await refreshProfile(user.id);

      localStorage.setItem('onboardingCompleted', 'true');
      localStorage.setItem('userProfile', state.userProfile || '');
      localStorage.setItem('whAileUsername', username);

      // Cadastro veio do WhatsApp: já temos o número, vincula e finaliza
      if (await finishWithWhatsAppInvite(user.id)) return;

      // Show WhatsApp step instead of completing
      setShowPersonalization(false);
      setShowWhatsApp(true);

    } catch (error) {
      console.error('❌ [ONBOARDING] Erro:', error);
      toast.error(translate(readStoredLocale() || 'pt', 'onboarding.profileCreateError'));
    } finally {
      setIsCreatingProfile(false);
    }
  };

  const welcomeToast = () =>
    toast.success(translate(readStoredLocale() || 'pt', 'onboarding.welcome'));

  const handleWhatsAppComplete = async () => {
    await refreshProfile();
    welcomeToast();
    onComplete();
  };

  const handleWhatsAppSkip = async () => {
    await refreshProfile();
    welcomeToast();
    onComplete();
  };

  // RENDER: WhatsApp Step
  if (showWhatsApp) {
    return (
      <WhatsAppStep
        onComplete={handleWhatsAppComplete}
        onSkip={handleWhatsAppSkip}
        displayName={profileName}
      />
    );
  }

  // RENDER: Account Creation Step
  if (showAccountCreation) {
    return <AccountCreationStep onComplete={handleAccountCreated} autoLogin={!!waToken} />;
  }

  // RENDER: Personalization Step
  if (showPersonalization) {
    return (
      <PersonalizationStep
        onComplete={handlePersonalizationComplete}
        isLoading={isCreatingProfile}
        suggestedName={waSession?.displayName || undefined}
      />

    );
  }

  return null;
};
