
import { AIChat } from "@/components/chat/AIChat";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";

const Index = () => {
  return (
    <div className="container mx-auto p-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">WhAiLe</h1>
        <p className="text-muted-foreground">Your AI-Powered Crypto Assistant</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          <PortfolioSummary />
          <PersonalPortfolio />
          <AssetDistribution />
          <QuickTrade />
          <BuyCrypto />
          <InsuranceOptions />
        </div>
        <div className="space-y-4">
          <AIChat />
        </div>
      </div>
    </div>
  );
};

export default Index;
