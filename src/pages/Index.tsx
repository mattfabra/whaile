import React, { useEffect, useState } from "react";
// AI Chat removed
import { Header } from "@/components/layout/Header";
import { HomeAlfredChat } from "@/components/home/HomeAlfredChat";
import { HomeGrid } from "@/components/home/HomeGrid";
import { HomeGreeting } from "@/components/home/HomeGreeting";
import { FeatureCarousel } from "@/components/dashboard/FeatureCarouselWrapper";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { Dialog } from "@/components/ui/dialog";
import { useLocation } from "react-router-dom";
import { useWallet } from "@/contexts/WalletContext";
import { useAuth } from "@/contexts/AuthContext";
import { useOnboarding } from "@/hooks/useOnboarding";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";


const Index = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [showInsuranceDialog, setShowInsuranceDialog] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const location = useLocation();
  
  // Use wallet context to ensure it's available before rendering chat
  const wallet = useWallet();
  const { user, profile, isLoading: authLoading } = useAuth();
  const { needsOnboarding, resetOnboardingFromURL } = useOnboarding();
  
  // Check if onboarding is needed - wait for auth + profile to load
  useEffect(() => {
    // Don't check until auth is ready
    if (authLoading) return;

    // If we have a Supabase user but profile hasn't loaded yet, wait —
    // otherwise we'd flash the onboarding while the wallet-based relink runs.
    if (user && !profile) return;

    // Guard: only evaluate once per session to prevent loops
    if (sessionStorage.getItem('onboardingChecked')) {
      setShowOnboarding(false);
      return;
    }

    if (location.pathname === '/') {
      const shouldShow = needsOnboarding();
      console.log('Verificando onboarding:', { shouldShow, hasProfile: !!profile });
      setShowOnboarding(shouldShow);
      sessionStorage.setItem('onboardingChecked', 'true');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, profile]);

  useEffect(() => {
    console.log("Index page mounted");
    document.title = "WhAiLe - Home";
    
    // Check for reset parameter
    resetOnboardingFromURL();
    
    // Check if in extension context
    const isExtension = window.location.protocol === "chrome-extension:" || 
                        window.location.protocol === "moz-extension:" ||
                        /Extension/.test(navigator.userAgent);
    
    if (isExtension) {
      console.log("Application loaded in extension context");
    }
    
    // Mark as loaded
    setIsLoaded(true);
    
    // Check if we should show insurance options based on navigation state
    if (location.state && location.state.showInsuranceOptions) {
      setShowInsuranceDialog(true);
      // Clean up the state to prevent showing dialog on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location, resetOnboardingFromURL]);

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    sessionStorage.setItem('onboardingChecked', 'true');
  };

  const handleShowInsurance = () => {
    console.log("Opening insurance dialog from Index");
    setShowInsuranceDialog(true);
  };

  const handleCloseInsurance = () => {
    console.log("Closing insurance dialog from Index");
    setShowInsuranceDialog(false);
  };

  // AI Chat removed

  // Show onboarding if needed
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
          <div className="mx-auto">
            <FeatureCarousel onShowInsurance={handleShowInsurance} />
          </div>
        </div>
      </main>

      {/* Single Dialog instance for insurance options */}
      {showInsuranceDialog && (
        <Dialog open={showInsuranceDialog} onOpenChange={handleCloseInsurance}>
          <InsuranceOptions onClose={handleCloseInsurance} />
        </Dialog>
      )}

    </div>
  );
};

export default Index;
