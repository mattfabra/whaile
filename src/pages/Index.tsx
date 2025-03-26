
import React, { useEffect } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Header } from "@/components/layout/Header";
import { MainBento } from "@/components/dashboard/MainBento";
import { FeatureCarousel } from "@/components/dashboard/FeatureCarousel";

const Index = () => {
  useEffect(() => {
    console.log("Index page mounted");
    document.title = "WhAiLe - Home";
    
    // Add a fallback to catch errors
    const timeout = setTimeout(() => {
      const mainContent = document.querySelector('main');
      if (!mainContent || mainContent.innerHTML.trim() === '') {
        console.log("Main content not rendering, forcing update");
        window.location.reload();
      }
    }, 3000);
    
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="px-4 py-4">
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
