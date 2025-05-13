
import React, { useEffect, useState } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Header } from "@/components/layout/Header";
import { MainBento } from "@/components/dashboard/MainBento";
import { FeatureCarousel } from "@/components/dashboard/FeatureCarouselWrapper";
import { InsuranceOptionsPopup } from "@/components/insurance/InsuranceOptionsPopup";

const Index = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [showInsuranceOptions, setShowInsuranceOptions] = useState(false);
  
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
    
    // Check if there's a trigger for the insurance popup from URL parameters
    const params = new URLSearchParams(window.location.search);
    if (params.get('showInsurance') === 'true') {
      setShowInsuranceOptions(true);
      // Clean up the URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
    
    // Mark as loaded
    setIsLoaded(true);
  }, []);

  // Function to trigger insurance popup from any component
  const handleShowInsurance = () => {
    setShowInsuranceOptions(true);
  };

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

      <AIChat />
      
      {/* Insurance Options Popup */}
      <InsuranceOptionsPopup 
        open={showInsuranceOptions} 
        onOpenChange={setShowInsuranceOptions} 
      />
    </div>
  );
};

export default Index;
