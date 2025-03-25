
import { AIChat } from "@/components/chat/AIChat";
import { Header } from "@/components/layout/Header";
import { MainBento } from "@/components/dashboard/MainBento";
import { FeatureCarousel } from "@/components/dashboard/FeatureCarousel";
import { useEffect } from "react";

const Index = () => {
  useEffect(() => {
    // Log when the Index component mounts to help debug
    console.log("Index component mounted");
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
