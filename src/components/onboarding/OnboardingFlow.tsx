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

interface OnboardingFlowProps {
  onComplete: () => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const { state, isLoading, answerQuestion, goToPreviousQuestion, getCurrentQuestion } = useOnboarding();
  const [showWelcome, setShowWelcome] = useState(true);
  const [displayedText, setDisplayedText] = useState('');
  const [showCompletion, setShowCompletion] = useState(false);
  
  // Flow states: welcome → questions → accountCreation → personalization → whatsapp → done
  const [showAccountCreation, setShowAccountCreation] = useState(false);
  const [showPersonalization, setShowPersonalization] = useState(false);
  const [showWhatsApp, setShowWhatsApp] = useState(false);
  const [isCreatingProfile, setIsCreatingProfile] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  
  const currentQuestion = getCurrentQuestion();

  const welcomeMessage = "Olá! Antes de entrar na WhAiLe, quero conhecer melhor o seu perfil para oferecer a melhor experiência. Responda a algumas perguntas rápidas 👇";

  // Typing effect for welcome message
  useEffect(() => {
    if (showWelcome) {
      let index = 0;
      const interval = setInterval(() => {
        if (index <= welcomeMessage.length) {
          setDisplayedText(welcomeMessage.slice(0, index));
          index++;
        } else {
          clearInterval(interval);
        }
      }, 30);
      return () => clearInterval(interval);
    }
  }, [showWelcome]);

  const handleStartOnboarding = () => {
    setShowWelcome(false);
  };

  const handleAnswer = async (answer: string) => {
    await answerQuestion(answer);
  };

  // After questionnaire completes → show account creation
  useEffect(() => {
    if (state.isComplete && state.userProfile && !showAccountCreation && !showPersonalization) {
      console.log('✅ [ONBOARDING] Questionário completo, mostrando criação de conta');
      setShowCompletion(true);
      const timer = setTimeout(() => {
        setShowCompletion(false);
        setShowAccountCreation(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [state.isComplete, state.userProfile, showAccountCreation, showPersonalization]);

  // After Privy account created → show personalization
  const handleAccountCreated = (address: string) => {
    console.log('✅ [ONBOARDING] Conta criada, wallet:', address);
    setWalletAddress(address);
    setShowAccountCreation(false);
    setShowPersonalization(true);
  };

  // After personalization → save profile & show WhatsApp step
  const handlePersonalizationComplete = async (username: string, selectedEmoji: string) => {
    setIsCreatingProfile(true);
    try {
      console.log('📝 [ONBOARDING] Salvando perfil:', { username, selectedEmoji, walletAddress });

      const user = await ensureSupabaseUser();
      
      if (!user) {
        throw new Error('Não foi possível preparar sua sessão no Supabase');
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          username: username,
          display_name: username,
          avatar_url: selectedEmoji,
          auth_method: 'privy',
          wallet_address: walletAddress,
          preferences: {
            emoji: selectedEmoji,
            userProfile: state.userProfile,
            onboardingCompleted: true,
            onboardingAnswers: state.answers,
          }
        }, { onConflict: 'user_id' });

      if (profileError) {
        console.error('❌ [ONBOARDING] Erro ao salvar perfil:', profileError);
      } else {
        // Sync AuthContext with the saved profile
        await refreshProfile(user.id);
      }

      localStorage.setItem('onboardingCompleted', 'true');
      localStorage.setItem('userProfile', state.userProfile || '');
      localStorage.setItem('whAileUsername', username);

      // Show WhatsApp step instead of completing
      setShowPersonalization(false);
      setShowWhatsApp(true);
    } catch (error) {
      console.error('❌ [ONBOARDING] Erro:', error);
      toast.error('Erro ao criar perfil. Tente novamente.');
    } finally {
      setIsCreatingProfile(false);
    }
  };

  const handleWhatsAppComplete = async () => {
    await refreshProfile();
    toast.success('Bem-vindo à WhAiLe! 🎉');
    onComplete();
  };

  const handleWhatsAppSkip = async () => {
    await refreshProfile();
    toast.success('Bem-vindo à WhAiLe! 🎉');
    onComplete();
  };

  // RENDER: WhatsApp Step
  if (showWhatsApp) {
    return <WhatsAppStep onComplete={handleWhatsAppComplete} onSkip={handleWhatsAppSkip} />;
  }

  // RENDER: Account Creation Step
  if (showAccountCreation) {
    return <AccountCreationStep onComplete={handleAccountCreated} />;
  }

  // RENDER: Personalization Step
  if (showPersonalization) {
    return (
      <PersonalizationStep
        onComplete={handlePersonalizationComplete}
        isLoading={isCreatingProfile}
      />
    );
  }

  // RENDER: Completion screen (after questionnaire)
  if (showCompletion && state.userProfile) {
    const profileLabels = {
      iniciante: 'Iniciante',
      intermediario: 'Intermediário',
      experiente: 'Experiente',
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4">
        <Card className="w-full max-w-lg p-8 space-y-6 border-2 border-primary/20 shadow-2xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-full bg-primary/10">
              <MessageCircle className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                Alfred AI
                <Sparkles className="h-5 w-5 text-primary animate-pulse" />
              </h2>
              <p className="text-sm text-muted-foreground">Seu assistente pessoal</p>
            </div>
          </div>
          <div className="min-h-[140px] p-8 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 space-y-4">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 mb-4">
                <Sparkles className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-2xl font-bold text-foreground mb-2">Perfil Configurado!</h3>
              <p className="text-foreground leading-relaxed text-lg">
                Você foi classificado como{' '}
                <span className="font-bold text-primary">{profileLabels[state.userProfile]}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
            <p className="text-sm text-muted-foreground">Preparando criação da sua conta...</p>
          </div>
        </Card>
      </div>
    );
  }

  // RENDER: Welcome screen
  if (showWelcome) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4">
        <Card className="w-full max-w-lg p-8 space-y-6 border-2 border-primary/20 shadow-2xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-full bg-primary/10">
              <MessageCircle className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
                Alfred AI
                <Sparkles className="h-5 w-5 text-primary animate-pulse" />
              </h2>
              <p className="text-sm text-muted-foreground">Seu assistente pessoal</p>
            </div>
          </div>
          <div className="min-h-[120px] p-4 rounded-lg bg-muted/50 border border-border/50">
            <p className="text-foreground leading-relaxed">
              {displayedText}
              {displayedText.length < welcomeMessage.length && (
                <span className="inline-block w-2 h-5 ml-1 bg-primary animate-pulse" />
              )}
            </p>
          </div>
          <Button
            onClick={handleStartOnboarding}
            className="w-full"
            size="lg"
            disabled={displayedText.length < welcomeMessage.length}
          >
            Começar
          </Button>
        </Card>
      </div>
    );
  }

  // RENDER: Questions
  if (!currentQuestion) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4">
      <Card className="w-full max-w-lg p-8 space-y-6 border-2 border-primary/20 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-full bg-primary/10">
            <MessageCircle className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-foreground">Alfred AI</h2>
            <p className="text-sm text-muted-foreground">Pergunta {state.currentQuestion + 1} de 3</p>
          </div>
        </div>
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((state.currentQuestion + 1) / 3) * 100}%` }}
          />
        </div>
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-muted/50 border border-border/50">
            <p className="text-foreground font-medium leading-relaxed">{currentQuestion.question}</p>
          </div>
          <div className="space-y-3">
            {currentQuestion.options.map((option) => (
              <Button
                key={option.value}
                onClick={() => handleAnswer(option.value)}
                variant="outline"
                size="lg"
                disabled={isLoading}
                className={cn(
                  "w-full justify-start text-left h-auto py-4 px-6",
                  "hover:bg-primary/10 hover:border-primary/50",
                  "transition-all duration-200",
                  state.answers[currentQuestion.id] === option.value && "bg-primary/10 border-primary"
                )}
              >
                <span className="flex-1">{option.text}</span>
              </Button>
            ))}
          </div>
          {state.currentQuestion > 0 && (
            <button
              onClick={goToPreviousQuestion}
              disabled={isLoading}
              className="mt-4 px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ← Voltar para pergunta anterior
            </button>
          )}
        </div>
        {isLoading && (
          <div className="text-center text-sm text-muted-foreground">Salvando seu perfil...</div>
        )}
      </Card>
    </div>
  );
};
