
import { RiskMitigationRules } from "../RiskMitigationRules";
import { useLanguage } from "@/contexts/LanguageContext";

export function DashboardHeader() {
  const { t } = useLanguage();
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-lg font-semibold">{t("lending.marketTitle")}</h2>
      <RiskMitigationRules />
    </div>
  );
}
