import React from "react";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";

export const HomeGrid: React.FC = () => {
  return (
    <div className="grid grid-cols-1 gap-6 mb-4 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-8">
      <section className="min-w-0" aria-label="Gráficos">
        <PortfolioSummary />
      </section>
      <section className="min-w-0" aria-label="Portfólio Pessoal">
        <PersonalPortfolio />
      </section>
    </div>
  );
};
