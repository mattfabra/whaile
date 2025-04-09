
import { Button } from "@/components/ui/button";
import { ArrowDownUp } from "lucide-react";

interface SwapActionProps {
  selectedCrypto: string;
  targetCrypto: string;
  amount: string;
  handleSwap: () => void;
  handleSwapDirection: () => void;
  disabled?: boolean;
}

export const SwapAction = ({
  selectedCrypto,
  targetCrypto,
  amount,
  handleSwap,
  handleSwapDirection,
  disabled = false
}: SwapActionProps) => {
  const isSwapDisabled = !selectedCrypto || !targetCrypto || !amount || parseFloat(amount) <= 0 || disabled;
  
  const getSwapButtonText = () => {
    if (!selectedCrypto || !targetCrypto) {
      return "Selecione as moedas";
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      return "Insira uma quantidade";
    }
    
    if (disabled) {
      return "Saldo insuficiente";
    }
    
    return `Swap ${selectedCrypto} para ${targetCrypto}`;
  };
  
  return (
    <div className="mt-4">
      <Button
        onClick={handleSwap}
        disabled={isSwapDisabled}
        className="w-full py-6 text-base font-medium"
      >
        {getSwapButtonText()}
      </Button>
    </div>
  );
};
