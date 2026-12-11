import React from "react";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { HomeLegalDisclosure } from "@/components/home/HomeLegalDisclosure";
import { useLanguage } from "@/contexts/LanguageContext";

/** Charts stay mounted off-DOM-ish: hidden via CSS/flag so we can restore without rewrite. */
const SHOW_HOME_CHARTS = false;

export const HomeGrid: React.FC = () => {
  const { t } = useLanguage();

  return (
    <div className="mb-4 grid grid-cols-1 gap-6 lg:grid-cols-1 lg:gap-y-8">
      {SHOW_HOME_CHARTS ? (
        <section className="min-w-0" aria-label={t("home.chartsAria")}>
          <PortfolioSummary />
        </section>
      ) : (
        <div className="hidden" aria-hidden="true">
          {/* Charts kept in tree for easy restore — not rendered to users. */}
        </div>
      )}
      <section className="min-w-0" aria-label={t("home.personalPortfolio")}>
        <PersonalPortfolio />
        <HomeLegalDisclosure />
      </section>
    </div>
  );
};
