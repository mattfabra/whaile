
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { getTokenAPY, getTokenAPR } from "@/services/crypto/lending/lendingService";
import { Badge } from "@/components/ui/badge";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Skeleton } from "@/components/ui/skeleton";

interface CryptoCardProps {
  symbol: string;
  type: "lending" | "borrowing";
  isActive: boolean;
  onClick: () => void;
}

export function CryptoCard({ symbol, type, isActive, onClick }: CryptoCardProps) {
  // Get APY or APR based on type
  const rate = type === "lending" ? getTokenAPY(symbol) : getTokenAPR(symbol);
  const rateType = type === "lending" ? "APY" : "APR";
  const { prices } = useCryptoPrices();
  const [imageLoading, setImageLoading] = React.useState(true);
  const [imageError, setImageError] = React.useState(false);
  
  // Find token info including image
  const tokenInfo = prices.find(price => price.symbol.toUpperCase() === symbol.toUpperCase());
  
  return (
    <Card 
      className={`cursor-pointer transition-all hover:scale-105 ${
        isActive ? "border-2 border-primary" : ""
      }`}
      onClick={onClick}
    >
      <CardContent className="p-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold relative">
            {tokenInfo?.image && !imageError ? (
              <>
                {imageLoading && (
                  <div className="absolute inset-0">
                    <Skeleton className="w-8 h-8 rounded-full" />
                  </div>
                )}
                <img
                  src={tokenInfo.image}
                  alt={symbol}
                  className="w-8 h-8 rounded-full"
                  style={{ opacity: imageLoading ? 0 : 1 }}
                  onLoad={() => setImageLoading(false)}
                  onError={() => {
                    setImageLoading(false);
                    setImageError(true);
                  }}
                />
              </>
            ) : (
              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center text-xs font-semibold">
                {symbol.substring(0, 2)}
              </div>
            )}
          </div>
          <div>
            <p className="font-medium">{symbol}</p>
            <p className="text-xs text-muted-foreground">{rate}% {rateType}</p>
          </div>
        </div>
        {isActive && (
          <Badge variant="outline" className="bg-primary/10 text-primary">
            Ativo
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}
