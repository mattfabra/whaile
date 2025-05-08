
import { Card } from "@/components/ui/card";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { getEstimatedApy, getEstimatedApr } from "@/services/crypto/lendingService";
import { Button } from "@/components/ui/button";
import { ArrowUp, ArrowDown } from "lucide-react";

interface FeaturedCryptoCardsProps {
  onLend: (asset: string) => void;
  onBorrow: (asset: string) => void;
}

const FEATURED_CRYPTOS = ["BTC", "ETH", "SOL", "USDT"];

export function FeaturedCryptoCards({ onLend, onBorrow }: FeaturedCryptoCardsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
      {FEATURED_CRYPTOS.map((crypto) => {
        const apy = getEstimatedApy(crypto);
        const apr = getEstimatedApr(crypto);
        
        return (
          <Card key={crypto} className="p-3 hover:shadow-md transition-shadow">
            <div className="flex justify-between items-center mb-3">
              <div className="font-medium text-lg">{crypto}</div>
              <div className="text-xs bg-muted/50 px-2 py-1 rounded-full">
                Popular
              </div>
            </div>
            
            <div className="space-y-3 mb-3">
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center">
                  <ArrowUp className="h-3 w-3 text-green-500 mr-1" />
                  <span>APY</span>
                </div>
                <span className="font-medium text-green-500">
                  {formatStakingNumber(apy)}%
                </span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center">
                  <ArrowDown className="h-3 w-3 text-amber-500 mr-1" />
                  <span>APR</span>
                </div>
                <span className="font-medium text-amber-500">
                  {formatStakingNumber(apr)}%
                </span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                variant="outline"
                className="w-full text-xs"
                onClick={() => onLend(crypto)}
              >
                Emprestar
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="w-full text-xs"
                onClick={() => onBorrow(crypto)}
              >
                Tomar
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
