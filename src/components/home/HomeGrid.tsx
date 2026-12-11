import React from "react";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { useLanguage } from "@/contexts/LanguageContext";

/** Portfolio first; charts below (Berry Home order). */
export const HomeGrid: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="mb-4 grid grid-cols-1 gap-6 lg:gap-y-8">
      <section className="min-w-0" aria-label={t("home.personalPortfolio")}>
        <PersonalPortfolio />
      </section>
      <section className="min-w-0" aria-label={t("home.chartsAria")}>
        <PortfolioSummary />
      </section>
    </div>
  );
};
