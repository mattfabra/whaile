
import React, { useEffect, useState } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Header } from "@/components/layout/Header";
import { MainBento } from "@/components/dashboard/MainBento";
import { FeatureCarousel } from "@/components/dashboard/FeatureCarousel";
import { toast } from "sonner";

const Index = () => {
  const [isLoaded, setIsLoaded] = useState(false);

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
    
    // Add a fallback to catch errors
    const timeout = setTimeout(() => {
      const mainContent = document.querySelector('main');
      if (!mainContent || mainContent.innerHTML.trim() === '') {
        console.log("Main content not rendering, forcing update");
        toast.error("Problema ao carregar o conteúdo. Recarregando a página.");
        window.location.reload();
      }
    }, 3000);
    
    return () => clearTimeout(timeout);
  }, []);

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
