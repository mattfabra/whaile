
import React, { useEffect, useState } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Header } from "@/components/layout/Header";
import { MainBento } from "@/components/dashboard/MainBento";
import { FeatureCarousel } from "@/components/dashboard/FeatureCarousel";
import { useWallet } from "@/contexts/WalletContext";

const Index = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const { assets } = useWallet();
  
  const usdtAsset = assets.find(asset => asset.symbol === 'USDT');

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
    
    // Mark as loaded with a slight delay to ensure smooth transitions
    const timer = setTimeout(() => {
      console.log("USDT balance:", usdtAsset?.amount || "0");
      setIsLoaded(true);
    }, 300);
    
    return () => clearTimeout(timer);
  }, [usdtAsset]);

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
          <FeatureCarousel />
        </div>
      </main>

      <AIChat />
    </div>
  );
};

export default Index;
