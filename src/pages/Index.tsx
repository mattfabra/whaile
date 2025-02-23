
import { AIChat } from "@/components/chat/AIChat";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { Button } from "@/components/ui/button";
import { Wallet, Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div>
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto p-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">WhAiLe</h1>
              <p className="text-muted-foreground">Your AI-Powered Crypto Assistant</p>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon">
                <Bell className="h-5 w-5" />
              </Button>
              <Button 
                onClick={() => navigate('/deposit')}
                className="gap-2"
              >
                <Wallet className="h-5 w-5" />
                Deposit
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto p-4">
        <div className="grid gap-4 md:grid-cols-2">
          {/* Left Column - Trading & Portfolio */}
          <div className="space-y-4">
            {/* Key Stats Row */}
            <div className="grid grid-cols-2 gap-4">
              <PortfolioSummary />
              <AssetDistribution />
            </div>
            
            {/* Trading Section */}
            <div className="space-y-4">
              <QuickTrade />
              <BuyCrypto />
            </div>
            
            {/* Portfolio Section */}
            <div className="space-y-4">
              <PersonalPortfolio />
              <InsuranceOptions />
            </div>
          </div>

          {/* Right Column - AI Chat */}
          <div className="space-y-4">
            <AIChat />
          </div>
        </div>
      </div>

      {/* Toast for notifications is already included in App.tsx */}
    </div>
  );
};

export default Index;
