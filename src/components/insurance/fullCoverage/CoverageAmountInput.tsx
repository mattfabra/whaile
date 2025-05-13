
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CoverageAmountInputProps {
  coverageAmount: string;
  setCoverageAmount: (value: string) => void;
}

export const CoverageAmountInput = ({
  coverageAmount,
  setCoverageAmount,
}: CoverageAmountInputProps) => {
  return (
    <div className="space-y-2">
      <Label htmlFor="coverage-amount">Valor a Proteger (USD)</Label>
      <Input
        id="coverage-amount"
        type="number"
        placeholder="Digite o valor que deseja proteger"
        value={coverageAmount}
        onChange={(e) => setCoverageAmount(e.target.value)}
        className="w-full"
      />
    </div>
  );
};
