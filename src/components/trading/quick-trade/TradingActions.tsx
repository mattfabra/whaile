
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface TradingActionsProps {
  selectedCrypto: string;
  amount: string;
  onBuy: () => void;
  onSell: () => void;
}

export const TradingActions: React.FC<TradingActionsProps> = ({
  selectedCrypto,
  amount,
  onBuy,
  onSell
}) => {
  const { toast } = useToast();

  const handleAction = (action: () => void) => {
    if (!selectedCrypto || !amount) {
      toast({
        title: "Error",
        description: "Please select a cryptocurrency and enter an amount",
        variant: "destructive",
      });
      return;
    }
    action();
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <Button 
        className="bg-success hover:bg-success/90"
        onClick={() => handleAction(onBuy)}
      >
        Buy
      </Button>
      <Button 
        className="bg-destructive hover:bg-destructive/90"
        onClick={() => handleAction(onSell)}
      >
        Sell
      </Button>
    </div>
  );
};
