
import { AIChat } from "@/components/chat/AIChat";
import { Header } from "@/components/layout/Header";
import { MainBento } from "@/components/dashboard/MainBento";
import { FeatureCarousel } from "@/components/dashboard/FeatureCarousel";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowRight, Coins } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="px-4 py-4">
        <div className="max-w-md mx-auto">
          <MainBento />
          <FeatureCarousel />
          
          <div className="mt-6 bg-muted/50 rounded-lg p-4 border border-border">
            <div className="flex items-center gap-3 mb-2">
              <Coins className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Earn Passive Income</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Stake your crypto assets and earn up to 12.8% APY with our secure staking platform.
            </p>
            <Link to="/staking">
              <Button variant="outline" className="w-full">
                Start Staking <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <AIChat />
    </div>
  );
};

export default Index;
