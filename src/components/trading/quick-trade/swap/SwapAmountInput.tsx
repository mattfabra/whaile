
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SwapAmountInputProps {
  amount: string;
  onAmountChange: (value: string) => void;
  calculatedValue?: string | null;
  showMaxButton?: boolean;
  onMaxClick?: () => void;
  readOnly?: boolean;
  selectedCrypto?: string;  // Adicionado para mostrar o símbolo da moeda
}

export const SwapAmountInput = ({
  amount,
  onAmountChange,
  calculatedValue,
  showMaxButton,
  onMaxClick,
  readOnly,
  selectedCrypto
}: SwapAmountInputProps) => {
  return (
    <div className="relative mt-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Input
            type="number"
            value={amount}
            onChange={(e) => onAmountChange(e.target.value)}
            className="w-full p-2 pr-16 text-xl font-medium bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="0.00"
            min="0"
            step="any"
            readOnly={readOnly}
          />
          
          {selectedCrypto && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
              {selectedCrypto}
            </div>
          )}
        </div>
        
        {showMaxButton && onMaxClick && (
          <Button 
            onClick={onMaxClick}
            variant="outline" 
            size="sm"
            className="h-8 px-3 text-xs font-medium shrink-0 shadow-sm hover:bg-muted/50"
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
