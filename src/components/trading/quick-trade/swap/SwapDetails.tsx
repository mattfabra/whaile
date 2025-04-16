
import { Card } from "@/components/ui/card";

interface SwapDetailsProps {
  selectedCrypto: string;
  targetCrypto: string;
  amount: string;
  estimatedTargetAmount: string;
  swapDetails: {
    fee: number;
    slippageAmount: number;
    netAmount: number;
  };
  slippage: number;
}

export const SwapDetails = ({
  selectedCrypto,
  targetCrypto,
  amount,
  estimatedTargetAmount,
  swapDetails,
  slippage
}: SwapDetailsProps) => {
  return (
    <Card className="p-3 mt-2 bg-muted/5 border border-border">
      <h3 className="text-sm font-semibold mb-2">Transaction Details</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Swap Fee (0.5%):</span>
          <span>{swapDetails.fee.toFixed(6)} {targetCrypto}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Slippage ({slippage}%):</span>
          <span>{swapDetails.slippageAmount.toFixed(6)} {targetCrypto}</span>
        </div>
        <div className="flex justify-between font-medium">
          <span>Net amount after fees:</span>
          <span>{swapDetails.netAmount.toFixed(6)} {targetCrypto}</span>
        </div>
        <div className="pt-2 border-t border-border mt-2 text-xs">
          You are swapping {amount} {selectedCrypto} for approximately {swapDetails.netAmount.toFixed(6)} {targetCrypto}
        </div>
      </div>
    </Card>
  );
};
