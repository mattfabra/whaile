
import React, { useEffect, useState } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Header } from "@/components/layout/Header";
import { MainBento } from "@/components/dashboard/MainBento";
import { FeatureCarousel } from "@/components/dashboard/FeatureCarouselWrapper";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { Dialog } from "@/components/ui/dialog";
import { useLocation } from "react-router-dom";
import { useWallet } from "@/contexts/WalletContext";

const Index = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [showInsuranceDialog, setShowInsuranceDialog] = useState(false);
  const location = useLocation();
  
  // Use wallet context to ensure it's available before rendering chat
  const wallet = useWallet();
  
  useEffect(() => {
    console.log("Index page mounted");
    document.title = "WhAiLe - Home";
    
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
  }, [location]);

  const handleShowInsurance = () => {
    console.log("Opening insurance dialog from Index");
    setShowInsuranceDialog(true);
  };

  const handleCloseInsurance = () => {
    console.log("Closing insurance dialog from Index");
    setShowInsuranceDialog(false);
  };

  // Only render AIChat if wallet context is available
  const shouldRenderChat = wallet && isLoaded;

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
          <MainBento />
          <FeatureCarousel onShowInsurance={handleShowInsurance} />
        </div>
      </main>

      {/* Single Dialog instance for insurance options */}
      {showInsuranceDialog && (
        <Dialog open={showInsuranceDialog} onOpenChange={handleCloseInsurance}>
          <InsuranceOptions onClose={handleCloseInsurance} />
        </Dialog>
      )}

      {/* Only render AIChat when wallet context is properly available */}
      {shouldRenderChat && <AIChat />}
    </div>
  );
};

export default Index;
