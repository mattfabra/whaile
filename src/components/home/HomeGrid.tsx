import React from "react";
import { Card } from "@/components/ui/card";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { HomeActivePositionsCard } from "./HomeActivePositionsCard";

export const HomeGrid: React.FC = () => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
      <Card className="overflow-hidden p-3 border-primary/20">
        <PortfolioSummary />
      </Card>
      <Card className="overflow-hidden p-3">
        <PersonalPortfolio />
      </Card>
      <Card className="overflow-hidden p-3">
        <AssetDistribution />
      </Card>
      <div className="overflow-hidden">
        <HomeActivePositionsCard />
      </div>
    </div>
  );
};
