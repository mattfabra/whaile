
import { ShieldAlert } from "lucide-react";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

interface LoanToValueIndicatorProps {
  userLTV: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export function LoanToValueIndicator({ userLTV, riskLevel }: LoanToValueIndicatorProps) {
  const riskColor = riskLevel === 'high' ? "text-red-500" : riskLevel === 'medium' ? "text-orange-500" : "text-green-500";

  if (userLTV <= 0) return null;

  return (
    <div className="bg-muted/20 p-3 rounded-lg mb-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <ShieldAlert className={`h-4 w-4 ${riskColor}`} />
        <div>
          <p className="text-xs font-medium">Loan-to-Value (LTV)</p>
          <p className="text-xs text-muted-foreground">
            Risco {riskLevel === 'high' ? 'alto' : riskLevel === 'medium' ? 'médio' : 'baixo'}
          </p>
        </div>
      </div>
      <div className={`text-lg font-bold ${riskColor}`}>
        {formatStakingNumber(userLTV)}%
      </div>
    </div>
  );
}
