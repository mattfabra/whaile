import React from "react";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { useLanguage } from "@/contexts/LanguageContext";

export const HomeGrid: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-1 gap-6 mb-4 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-8">
      <section className="min-w-0" aria-label={t("home.chartsAria")}>
        <PortfolioSummary />
      </section>
      <section className="min-w-0" aria-label={t("home.personalPortfolio")}>
        <PersonalPortfolio />
      </section>
    </div>
  );
};
