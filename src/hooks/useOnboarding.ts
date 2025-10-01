import { useState, useCallback, useEffect } from 'react';
import { OnboardingQuestion, OnboardingState, UserProfileType } from '@/types/onboarding';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const ONBOARDING_QUESTIONS: OnboardingQuestion[] = [
  {
    id: 1,
    question: "Você já investiu em criptomoedas antes?",
    options: [
      { text: "Nunca (sou iniciante)", value: "nunca", points: 0 },
      { text: "Já testei algumas vezes (intermediário)", value: "algumas", points: 1 },
      { text: "Invisto com frequência (experiente)", value: "frequente", points: 2 },
    ],
  },
  {
    id: 2,
    question: "Você se sente confortável com termos como swap, staking e pools de liquidez?",
    options: [
      { text: "Não, prefiro explicações simples", value: "simples", points: 0 },
      { text: "Mais ou menos, às vezes preciso de ajuda", value: "medio", points: 1 },
      { text: "Sim, entendo bem esses conceitos", value: "avancado", points: 2 },
    ],
  },
  {
    id: 3,
    question: "O que você mais quer fazer por aqui?",
    options: [
      { text: "Aprender e explorar", value: "aprender", points: 0 },
      { text: "Investir de forma simples e rápida", value: "investir", points: 1 },
      { text: "Operar com eficiência (já tenho experiência)", value: "operar", points: 2 },
    ],
  },
];

export const useOnboarding = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [state, setState] = useState<OnboardingState>({
    currentQuestion: 0,
    answers: {},
    isComplete: false,
    userProfile: null,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Reset onboarding if URL parameter is present
  const resetOnboardingFromURL = useCallback(async () => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('resetOnboarding') === 'true') {
      console.log('Resetting onboarding from URL parameter');
      
      // Clear both localStorage AND sessionStorage
      localStorage.removeItem('onboardingCompleted');
      localStorage.removeItem('userProfile');
      localStorage.removeItem('onboardingAnswers');
      
      sessionStorage.removeItem('onboardingCompleted');
      sessionStorage.removeItem('userProfile');
      
      // Reset state
      setState({
        currentQuestion: 0,
        answers: {},
        isComplete: false,
        userProfile: null,
      });

      // If user is authenticated, also clear from database
      if (user) {
        setIsLoading(true);
        try {
          const { error } = await supabase
            .from('profiles')
            .update({
              preferences: {
                ...profile?.preferences,
                onboardingCompleted: false,
                userProfile: null,
                onboardingAnswers: null,
              },
            })
            .eq('user_id', user.id);

          if (error) {
            console.error('Error clearing onboarding from database:', error);
          } else {
            await refreshProfile();
          }
        } catch (error) {
          console.error('Error in resetOnboardingFromURL:', error);
        } finally {
          setIsLoading(false);
        }
      }

      // Remove the parameter from URL
      urlParams.delete('resetOnboarding');
      const newUrl = window.location.pathname + (urlParams.toString() ? '?' + urlParams.toString() : '');
      window.history.replaceState({}, '', newUrl);
      
      toast.info('Onboarding resetado. Você pode começar novamente.');
    }
  }, [user, profile, refreshProfile]);

  const needsOnboarding = useCallback((): boolean => {
    // FIRST: Check sessionStorage (persists during browser session, survives page reloads)
    // This prevents onboarding loop in test mode after completion
    const sessionCompleted = sessionStorage.getItem('onboardingCompleted');
    if (sessionCompleted === 'true') {
      return false;
    }

    // SECOND: Check localStorage (for returning users)
    const localCompleted = localStorage.getItem('onboardingCompleted');
    const localProfile = localStorage.getItem('userProfile');
    
    // If localStorage has completion data, user doesn't need onboarding
    if (localCompleted === 'true' && localProfile) {
      // Also set sessionStorage for consistency
      sessionStorage.setItem('onboardingCompleted', 'true');
      return false;
    }

    // THIRD: If authenticated, check profile in database
    if (user && profile) {
      const dbCompleted = profile?.preferences?.onboardingCompleted === true;
      const dbProfile = profile?.preferences?.userProfile;
      
      // If DB has the data, sync to storage and don't show onboarding
      if (dbCompleted && dbProfile) {
        localStorage.setItem('onboardingCompleted', 'true');
        localStorage.setItem('userProfile', dbProfile);
        sessionStorage.setItem('onboardingCompleted', 'true');
        return false;
      }
    }

    // Default: needs onboarding
    return true;
  }, [user, profile]);

  const calculateProfile = useCallback((answers: Record<number, string>): UserProfileType => {
    let totalPoints = 0;
    
    Object.entries(answers).forEach(([questionId, value]) => {
      const question = ONBOARDING_QUESTIONS.find(q => q.id === parseInt(questionId));
      const option = question?.options.find(o => o.value === value);
      if (option) {
        totalPoints += option.points;
      }
    });

    // 0-2 points: iniciante
    // 3-4 points: intermediario
    // 5-6 points: experiente
    if (totalPoints <= 2) return 'iniciante';
    if (totalPoints <= 4) return 'intermediario';
    return 'experiente';
  }, []);

  const answerQuestion = useCallback(async (answer: string) => {
    const currentQ = ONBOARDING_QUESTIONS[state.currentQuestion];
    const newAnswers = { ...state.answers, [currentQ.id]: answer };
    
    // Check if this is the last question
    const isLastQuestion = state.currentQuestion === ONBOARDING_QUESTIONS.length - 1;
    
    if (isLastQuestion) {
      // Calculate final profile
      const finalProfile = calculateProfile(newAnswers);
      
      setIsLoading(true);
      try {
        // Save to BOTH localStorage AND sessionStorage
        // sessionStorage ensures it persists during browser session (prevents test mode loop)
        localStorage.setItem('userProfile', finalProfile);
        localStorage.setItem('onboardingCompleted', 'true');
        localStorage.setItem('onboardingAnswers', JSON.stringify(newAnswers));
        
        sessionStorage.setItem('onboardingCompleted', 'true');
        sessionStorage.setItem('userProfile', finalProfile);

        // If user is authenticated, also save to database
        if (user) {
          const { error } = await supabase
            .from('profiles')
            .update({
              preferences: {
                ...profile?.preferences,
                userProfile: finalProfile,
                onboardingCompleted: true,
                onboardingAnswers: newAnswers,
              },
            })
            .eq('user_id', user.id);

          if (error) throw error;
          
          // Refresh profile
          await refreshProfile();
        }

        // Update local state
        setState({
          ...state,
          answers: newAnswers,
          isComplete: true,
          userProfile: finalProfile,
        });

        toast.success(`Perfil configurado como ${finalProfile}!`);
      } catch (error) {
        console.error('Erro ao salvar perfil:', error);
        toast.error('Erro ao salvar perfil. Tente novamente.');
      } finally {
        setIsLoading(false);
      }
    } else {
      // Move to next question
      setState({
        ...state,
        answers: newAnswers,
        currentQuestion: state.currentQuestion + 1,
      });
    }
  }, [state, user, profile, calculateProfile, refreshProfile]);

  const goToPreviousQuestion = useCallback(() => {
    if (state.currentQuestion > 0) {
      setState({
        ...state,
        currentQuestion: state.currentQuestion - 1,
      });
    }
  }, [state]);

  const getCurrentQuestion = useCallback((): OnboardingQuestion | null => {
    return ONBOARDING_QUESTIONS[state.currentQuestion] || null;
  }, [state.currentQuestion]);

  const resetOnboarding = useCallback(() => {
    setState({
      currentQuestion: 0,
      answers: {},
      isComplete: false,
      userProfile: null,
    });
  }, []);

  const getUserProfile = useCallback((): UserProfileType | null => {
    // First check if profile is in database
    if (profile?.preferences?.userProfile) {
      return profile.preferences.userProfile;
    }
    
    // Fallback to localStorage
    const storedProfile = localStorage.getItem('userProfile') as UserProfileType | null;
    return storedProfile;
  }, [profile]);

  return {
    state,
    isLoading,
    needsOnboarding,
    answerQuestion,
    goToPreviousQuestion,
    getCurrentQuestion,
    resetOnboarding,
    resetOnboardingFromURL,
    getUserProfile,
    questions: ONBOARDING_QUESTIONS,
  };
};
