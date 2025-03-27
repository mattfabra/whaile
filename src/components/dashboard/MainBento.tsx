
import { Card } from "@/components/ui/card";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";

export const MainBento = () => {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 mb-4">
        <Card className="overflow-hidden border-primary/20 p-3">
          <PortfolioSummary />
        </Card>
        
        <div className="grid grid-cols-2 gap-3">
          <Card className="overflow-hidden p-3">
            <PersonalPortfolio />
          </Card>
          
          <Card className="overflow-hidden p-3">
            <AssetDistribution />
          </Card>
        </div>
      </div>
    </>
  );
};
