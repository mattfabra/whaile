import React, { useEffect, useState } from "react";
import { Header } from "@/components/layout/Header";
import { HomeAlfredChat } from "@/components/home/HomeAlfredChat";
import { HomeGrid } from "@/components/home/HomeGrid";
import { HomeGreeting } from "@/components/home/HomeGreeting";
import { HomeActionGrid } from "@/components/home/HomeActionGrid";
import { AddFundsModal } from "@/components/onramp/AddFundsModal";
import { WithdrawFundsModal } from "@/components/offramp/WithdrawFundsModal";
import { useLocation } from "react-router-dom";
import { useWallet } from "@/contexts/WalletContext";
import { useAuth } from "@/contexts/AuthContext";
import { useOnboarding } from "@/hooks/useOnboarding";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";


const Index = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showAddFunds, setShowAddFunds] = useState(false);
  const [addFundsToken, setAddFundsToken] = useState<'SOL' | 'USDC'>('SOL');
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawToken, setWithdrawToken] = useState<'SOL' | 'USDC' | 'USDT'>('SOL');

  const location = useLocation();

  const wallet = useWallet();
  const { user, profile, isLoading: authLoading } = useAuth();
  const { needsOnboarding, resetOnboardingFromURL } = useOnboarding();


  useEffect(() => {
    if (authLoading) return;
    if (user && !profile) return;

    // Cadastro iniciado no WhatsApp: sempre abre o onboarding
    const hasWaInvite =
      new URLSearchParams(window.location.search).has('wa') ||
      !!sessionStorage.getItem('whaileWaOnboardingToken');
    if (hasWaInvite && !profile?.wallet_address) {
      sessionStorage.removeItem('onboardingChecked');
      setShowOnboarding(true);
      return;
    }


    if (sessionStorage.getItem('onboardingChecked')) {
      setShowOnboarding(false);
      return;
    }

    if (location.pathname === '/') {
      const shouldShow = needsOnboarding();
      setShowOnboarding(shouldShow);
      sessionStorage.setItem('onboardingChecked', 'true');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, profile]);


  useEffect(() => {
    document.title = "Whaile - Home";
    resetOnboardingFromURL();
    setIsLoaded(true);
  }, [location, resetOnboardingFromURL]);

  // Link "adicionar fundos" vindo do WhatsApp: abre o onramp direto na Home
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (action !== 'add-funds' && action !== 'withdraw') return;
    if (showOnboarding) return;
    if (action === 'add-funds') {
      setAddFundsToken(params.get('token') === 'USDC' ? 'USDC' : 'SOL');
      setShowAddFunds(true);
    } else {
      const t = (params.get('token') || 'SOL').toUpperCase();
      setWithdrawToken(t === 'USDC' ? 'USDC' : t === 'USDT' ? 'USDT' : 'SOL');
      setShowWithdraw(true);
    }
    params.delete('action');
    params.delete('token');
    params.delete('amount');
    const rest = params.toString();
    window.history.replaceState({}, '', rest ? `/?${rest}` : '/');
  }, [showOnboarding]);



  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    sessionStorage.setItem('onboardingChecked', 'true');
  };

  if (showOnboarding) {
    return <OnboardingFlow onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="px-4 py-4">
        {!isLoaded && (
          <div className="flex justify-center items-center min-h-[50vh]">
            <div className="animate-pulse text-center">
              <p>Carregando...</p>
            </div>
          </div>
        )}
        <div className="max-w-md mx-auto">
          <HomeGreeting />
          <HomeAlfredChat />
          <HomeGrid />
          <HomeActionGrid />
        </div>
      </main>

      <AddFundsModal open={showAddFunds} onOpenChange={setShowAddFunds} defaultToken={addFundsToken} />
      <WithdrawFundsModal open={showWithdraw} onOpenChange={setShowWithdraw} defaultToken={withdrawToken} />
    </div>
  );
};

export default Index;
