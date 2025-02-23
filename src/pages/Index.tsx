
import { AIChat } from "@/components/chat/AIChat";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-3">
          <div className="flex flex-col items-center justify-center mb-2">
            <div className="flex items-center gap-2 justify-center">
              <h1 className="text-2xl md:text-3xl font-bold">🐳 WhAiLe</h1>
            </div>
            <p className="text-sm text-muted-foreground">Your AI-Powered Crypto Assistant</p>
          </div>
          <div className="flex justify-end">
            <Button 
              onClick={() => navigate('/deposit')}
              className="gap-2"
              size="sm"
            >
              <Wallet className="h-4 w-4" />
              Deposit
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Left Column - Trading & Portfolio */}
          <div className="space-y-6">
            {/* Key Stats Row */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="min-w-0">
                <PortfolioSummary />
              </div>
              <div className="min-w-0">
                <AssetDistribution />
              </div>
            </div>
            
            {/* Trading Section */}
            <div className="space-y-6">
              <QuickTrade />
              <BuyCrypto />
            </div>
            
            {/* Portfolio Section */}
            <div className="space-y-6">
              <PersonalPortfolio />
              <InsuranceOptions />
            </div>
          </div>

          {/* Right Column - AI Chat */}
          <div className="space-y-6">
            <AIChat />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
