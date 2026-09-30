import React from "react";
import { Card } from "@/components/ui/card";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";

export const HomeGrid: React.FC = () => {
  return (
    <div className="grid grid-cols-1 gap-6 mb-4 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-8">
      <section className="min-w-0" aria-label="Evolução da carteira">
        <PortfolioSummary />
      </section>
      <section className="min-w-0" aria-label="Portfólio Pessoal">
        <PersonalPortfolio />
      </section>
      <Card className="overflow-hidden p-3 lg:col-span-2">
        <AssetDistribution />
      </Card>
    </div>
  );
};
