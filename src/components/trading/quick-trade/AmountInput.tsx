
import { Input } from "@/components/ui/input";

interface AmountInputProps {
  amount: string;
  setAmount: (value: string) => void;
  calculatedValue: string | null;
  estimatedTargetAmount?: string | null;
  targetCrypto?: string;
}

export const AmountInput: React.FC<AmountInputProps> = ({
  amount,
  setAmount,
  calculatedValue,
  estimatedTargetAmount,
  targetCrypto
}) => {
  return (
    <div className="space-y-2">
      <Input 
        type="number" 
        placeholder="Amount" 
        className="flex-1"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      
      {calculatedValue && (
        <div className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-md flex justify-between">
          <span>Valor estimado:</span>
          <span className="font-medium text-foreground">{calculatedValue}</span>
        </div>
      )}
      
      {estimatedTargetAmount && targetCrypto && (
        <div className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-md flex justify-between">
          <span>Quantidade estimada de {targetCrypto}:</span>
          <span className="font-medium text-foreground">{estimatedTargetAmount}</span>
        </div>
      )}
    </div>
  );
};
