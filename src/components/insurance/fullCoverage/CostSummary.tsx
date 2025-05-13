
import { Separator } from "@/components/ui/separator";

interface CostSummaryProps {
  premiums: {
    blockchain: string;
    p2p: string;
    discount: string;
    total: string;
    discountPercent: string;
  };
}

export const CostSummary = ({ premiums }: CostSummaryProps) => {
  const { blockchain, p2p, discount, total, discountPercent } = premiums;

  return (
    <div className="bg-muted/50 p-4 rounded-lg space-y-3">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Blockchain Insurance (5%)</span>
        <span>${blockchain}</span>
      </div>

      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">P2P Insurance (3%)</span>
        <span>${p2p}</span>
      </div>

      <div className="flex justify-between text-sm text-green-600">
        <span>Desconto Full Pack (-{discountPercent}%)</span>
        <span>-${discount}</span>
      </div>

      <Separator />

      <div className="flex justify-between font-medium">
        <span>Total</span>
        <span>${total}</span>
      </div>
    </div>
  );
};
