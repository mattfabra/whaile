
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";

interface CoverageFormProps {
  coverage: string;
  onCoverageChange: (value: string) => void;
  premiumDetails: {
    premium: number;
    oracleFee: number;
    networkFee: number;
    total: number;
  };
}

export const CoverageForm = ({
  coverage,
  onCoverageChange,
  premiumDetails,
}: CoverageFormProps) => {
  const { premium, oracleFee, networkFee, total } = premiumDetails;
  const hasValue = coverage !== "" && Number(coverage) > 0;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="coverage">Coverage Amount (USD)</Label>
        <Input
          id="coverage"
          type="number"
          placeholder="Digite o valor que deseja proteger"
          value={coverage}
          onChange={(e) => onCoverageChange(e.target.value)}
          className="w-full"
        />
      </div>

      {hasValue && (
        <div className="bg-muted/50 p-4 rounded-lg space-y-3">
          <div className="text-sm">Resumo de Custos:</div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Base Premium (5%)</span>
            <span>{formatCurrency(premium)}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Oracle Fee (0.5%)</span>
            <span>{formatCurrency(oracleFee)}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Network Fee (0.25%)</span>
            <span>{formatCurrency(networkFee)}</span>
          </div>

          <Separator />

          <div className="flex justify-between font-medium">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </div>
      )}
    </div>
  );
};
