
import { Button } from "@/components/ui/button";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { ArrowUp, ArrowDown } from "lucide-react";

interface LendingMarketCardProps {
  asset: string;
  apy: number;
  liquidity: number;
  utilized: number;
  apr?: number;
  onLend: (asset: string) => void;
  onBorrow: (asset: string) => void;
}

export function LendingMarketCard({ 
  asset, 
  apy, 
  liquidity, 
  utilized, 
  apr, 
  onLend, 
  onBorrow 
}: LendingMarketCardProps) {
  return (
    <div className="border rounded-lg p-4 hover:border-primary/50 transition-colors">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="font-semibold text-lg">{asset}</h3>
          <div className="flex gap-2 text-xs text-muted-foreground">
            <span>Liquidez: {formatStakingNumber(liquidity)}</span>
            <span>•</span>
            <span>Utilizado: {formatStakingNumber(utilized)}%</span>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="text-center p-2 bg-primary/5 rounded">
          <div className="flex items-center justify-center gap-1 text-sm text-green-500">
            <ArrowUp className="h-3 w-3" />
            <span>Emprestar</span>
          </div>
          <div className="text-lg font-medium">{formatStakingNumber(apy)}%</div>
          <div className="text-xs text-muted-foreground">APY</div>
        </div>
        
        <div className="text-center p-2 bg-primary/5 rounded">
          <div className="flex items-center justify-center gap-1 text-sm text-amber-500">
            <ArrowDown className="h-3 w-3" />
            <span>Tomar</span>
          </div>
          <div className="text-lg font-medium">{formatStakingNumber(apr || apy * 1.3)}%</div>
          <div className="text-xs text-muted-foreground">APR</div>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-2">
        <Button 
          size="sm" 
          variant="outline" 
          className="w-full"
          onClick={() => onLend(asset)}
        >
          Emprestar
        </Button>
        <Button 
          size="sm" 
          variant="outline" 
          className="w-full"
          onClick={() => onBorrow(asset)}
        >
          Tomar
        </Button>
      </div>
    </div>
  );
}
