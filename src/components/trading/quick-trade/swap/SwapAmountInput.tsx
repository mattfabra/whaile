
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SwapAmountInputProps {
  amount: string;
  onAmountChange: (value: string) => void;
  calculatedValue?: string | null;
  showMaxButton?: boolean;
  onMaxClick?: () => void;
  readOnly?: boolean;
}

export const SwapAmountInput = ({
  amount,
  onAmountChange,
  calculatedValue,
  showMaxButton,
  onMaxClick,
  readOnly
}: SwapAmountInputProps) => {
  return (
    <div className="relative mt-2">
      <div className="flex items-center gap-2">
        <Input
          type="number"
          value={amount}
          onChange={(e) => onAmountChange(e.target.value)}
          className="w-full p-2 text-xl font-medium bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
          placeholder="0.00"
          min="0"
          step="any"
          readOnly={readOnly}
        />
        
        {showMaxButton && onMaxClick && (
          <Button 
            onClick={onMaxClick}
            variant="outline" 
            size="sm"
            className="h-8 px-2 ml-2 text-xs shrink-0"
          >
            MAX
          </Button>
        )}
      </div>
      
      {calculatedValue && (
        <div className="text-xs text-muted-foreground mt-1 text-right">
          ≈ {calculatedValue}
        </div>
      )}
    </div>
  );
};
