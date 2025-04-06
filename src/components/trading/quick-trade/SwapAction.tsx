
import { Button } from "@/components/ui/button";
import { ArrowDownUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SwapActionProps {
  selectedCrypto: string;
  targetCrypto: string;
  amount: string;
  handleSwap: () => void;
  handleSwapDirection: () => void;
}

export const SwapAction: React.FC<SwapActionProps> = ({
  selectedCrypto,
  targetCrypto,
  amount,
  handleSwap,
  handleSwapDirection
}) => {
  const { toast } = useToast();

  const handleAction = () => {
    if (!selectedCrypto || !targetCrypto || !amount) {
      toast({
        title: "Error",
        description: "Please select tokens and enter an amount",
        variant: "destructive",
      });
      return;
    }
    handleSwap();
  };

  return (
    <div className="flex flex-col space-y-4">
      <div className="flex justify-center">
        <Button 
          variant="outline" 
          size="icon" 
          className="rounded-full h-10 w-10 bg-muted/10 hover:bg-muted/30 border-border transition-all transform hover:scale-110"
          onClick={handleSwapDirection}
        >
          <ArrowDownUp className="h-5 w-5 text-muted-foreground" />
        </Button>
      </div>
      
      <Button 
        className="w-full mt-4"
        onClick={handleAction}
      >
        Swap Tokens
      </Button>
    </div>
  );
};
