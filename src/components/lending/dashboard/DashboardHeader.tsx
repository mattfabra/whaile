
import { RiskMitigationRules } from "../RiskMitigationRules";

export function DashboardHeader() {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-lg font-semibold">Mercado de Empréstimos</h2>
      <RiskMitigationRules />
    </div>
  );
}
