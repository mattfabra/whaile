
import { Card } from "@/components/ui/card";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Globe } from "lucide-react";

export const MainBento = () => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  
  return (
    <>
      <div className="grid grid-cols-1 gap-3 mb-4">
        <Card className="overflow-hidden border-primary/20 p-3">
          <PortfolioSummary />
        </Card>
        
        <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
          <Card className="overflow-hidden p-3">
            <PersonalPortfolio />
          </Card>
          
          <Card className="overflow-hidden p-3">
            <AssetDistribution />
          </Card>
        </div>
        
        {/* Web3 Section */}
        <Card className="overflow-hidden p-4">
          <h3 className="text-sm font-semibold mb-3 text-center">🌐 Web3</h3>
          <div className="flex justify-center">
            <Button 
              variant="outline" 
              className="h-16 flex flex-col gap-1 text-xs w-full max-w-32"
              onClick={() => navigate('/web3')}
            >
              <Globe className="h-4 w-4" />
              <span>Web3 Dashboard</span>
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
};
