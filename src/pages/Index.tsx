import React, { lazy, Suspense, useEffect, useState } from "react";
import { preloadSwap } from "@/components/trading/preloadSwap";

const SwapDialog = lazy(() => preloadSwap().then(m => ({ default: m.SwapDialog })));
import { HomeTopBar } from "@/components/home/HomeTopBar";
import { HomeAlfredChat } from "@/components/home/HomeAlfredChat";
import { HomeBottomNav } from "@/components/home/HomeBottomNav";
import { HomeGrid } from "@/components/home/HomeGrid";
import { HomeGreeting } from "@/components/home/HomeGreeting";
import { PullToRefresh } from "@/components/home/PullToRefresh";
import { AddFundsModal } from "@/components/onramp/AddFundsModal";
import { WithdrawFundsModal } from "@/components/offramp/WithdrawFundsModal";
import { useLocation } from "react-router-dom";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useOnboarding } from "@/hooks/useOnboarding";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import type { AlfredChatSheetMode } from "@/components/alfred/AlfredChatPanel";


const Index = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showAddFunds, setShowAddFunds] = useState(false);
  const [addFundsToken, setAddFundsToken] = useState<'SOL' | 'USDC'>('SOL');
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawToken, setWithdrawToken] = useState<'SOL' | 'USDC' | 'USDT'>('SOL');
  const [chatSheetMode, setChatSheetMode] = useState<AlfredChatSheetMode>("collapsed");

  const [swapToken, setSwapToken] = useState<string | null>(null);
  const location = useLocation();

  const { user, profile, isLoading: authLoading, refreshProfile } = useAuth();
  const { address, isLoading: walletLoading, refreshBalance } = useUnifiedWallet();
  const { needsOnboarding, resetOnboardingFromURL } = useOnboarding();


  useEffect(() => {
    if (authLoading) return;
    if (user && !profile) {
      setShowOnboarding(false);
      return;
    }
    // Espera a carteira terminar de carregar: sem isso, quem volta depois de
    // dias (sessão expirada ou navegador que apagou os dados) caía no cadastro
    // antes de a conta existente ser reconhecida.
    if (walletLoading) return;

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

    if (location.pathname !== '/') return;

    if (!needsOnboarding()) {
      setShowOnboarding(false);
      sessionStorage.setItem('onboardingChecked', 'true');
      return;
    }

    // Antes de pedir o cadastro de novo, confere se essa carteira já tem conta.
    if (address) {
      void (async () => {
        try {
          const { data } = await supabase
            .rpc('get_public_profile_by_wallet', { p_wallet_address: address })
            .maybeSingle();

          if ((data as any)?.display_name) {
            localStorage.setItem('onboardingCompleted', 'true');
            setShowOnboarding(false);
            sessionStorage.setItem('onboardingChecked', 'true');
            if (user?.id) await refreshProfile(user.id);
            return;
          }
        } catch {
          /* sem resposta do servidor: segue o fluxo normal */
        }
        // Uma resposta lenta ou vazia não deve sobrescrever uma sessão válida.
        if (!user) {
          setShowOnboarding(true);
          sessionStorage.setItem('onboardingChecked', 'true');
        }
      })();
      return;
    }

    setShowOnboarding(true);
    sessionStorage.setItem('onboardingChecked', 'true');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, profile, walletLoading, address]);


  useEffect(() => {
    document.title = "Whaile - Home";
    resetOnboardingFromURL();
    setIsLoaded(true);
  }, [location, resetOnboardingFromURL]);

  // Link "adicionar fundos" vindo do WhatsApp: abre o onramp direto na Home
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (action !== 'add-funds' && action !== 'withdraw' && action !== 'swap') return;
    if (showOnboarding) return;
    if (action === 'swap') {
      // Link de alerta: só abre o Swap com o token de destino; nada é preparado nem assinado.
      const t = (params.get('token') || '').trim();
      if (/^[A-Za-z0-9]{2,12}$/.test(t)) setSwapToken(t);
    } else if (action === 'add-funds') {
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

  const chatOpen = chatSheetMode !== "collapsed";

  return (
    <div className="home-page min-h-screen bg-background pb-[calc(var(--home-chat-reserve,10.5rem)+env(safe-area-inset-bottom))]">
      <HomeTopBar />

      <main className="home-content px-4 pt-1 pb-4 lg:px-6 lg:py-6">
        {!isLoaded && (
          <div className="flex justify-center items-center min-h-[50vh]">
            <div className="animate-pulse text-center">
              <p>Carregando...</p>
            </div>
          </div>
        )}
        <PullToRefresh onRefresh={refreshBalance}>
        <div className="mx-auto max-w-md lg:max-w-7xl">
          <div className="home-greeting"><HomeGreeting /></div>
          <div className="min-w-0">
            <HomeGrid />
          </div>
        </div>
        </PullToRefresh>
      </main>

      <div className="home-chat-dock fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 pointer-events-none">
        <div className="mx-auto w-full max-w-md pointer-events-auto lg:max-w-2xl">
          <HomeAlfredChat onSheetModeChange={setChatSheetMode} />
        </div>
        <div className="pointer-events-auto w-full max-w-md lg:max-w-2xl">
          <HomeBottomNav hidden={chatOpen} />
        </div>
      </div>

      <AddFundsModal open={showAddFunds} onOpenChange={setShowAddFunds} defaultToken={addFundsToken} />
      <WithdrawFundsModal open={showWithdraw} onOpenChange={setShowWithdraw} defaultToken={withdrawToken} />
      {swapToken && <Suspense fallback={null}><SwapDialog open={!!swapToken} onOpenChange={o => { if (!o) setSwapToken(null); }} preselectedToken={swapToken} /></Suspense>}
    </div>
  );
};

export default Index;
