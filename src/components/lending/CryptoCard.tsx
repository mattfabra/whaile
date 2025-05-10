
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { getTokenAPY, getTokenAPR, getTokenLiquidity } from "@/services/crypto/lending";  // Updated import
import { Badge } from "@/components/ui/badge";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { X } from "lucide-react";
import { ClosePositionDialog } from "./ClosePositionDialog";

interface CryptoCardProps {
  symbol: string;
  type: "lending" | "borrowing";
  isActive: boolean;
  onClick: () => void;
  positionId?: string;
}

export function CryptoCard({ symbol, type, isActive, onClick, positionId }: CryptoCardProps) {
  // Get APY or APR based on type
  const rate = type === "lending" ? getTokenAPY(symbol) : getTokenAPR(symbol);
  const rateType = type === "lending" ? "APY" : "APR";
  const { prices } = useCryptoPrices();
  const [imageLoading, setImageLoading] = React.useState(true);
  const [imageError, setImageError] = React.useState(false);
  
  // Find token info including image
  const tokenInfo = prices.find(price => price.symbol.toUpperCase() === symbol.toUpperCase());
  
  // Get liquidity for this token
  const liquidity = getTokenLiquidity(symbol);
  const formattedLiquidity = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(liquidity);
  
  return (
    <Card 
      className={`cursor-pointer transition-all hover:scale-105 ${
        isActive ? "border-2 border-primary" : ""
      }`}
    >
      <CardContent className="p-3 flex flex-col">
        <div className="flex items-center justify-between mb-2" onClick={onClick}>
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
              <div className="flex space-x-2 text-xs text-muted-foreground">
                <span>{rate}% {rateType}</span>
                {!isActive && <span>• {formattedLiquidity}</span>}
              </div>
            </div>
          </div>
          {isActive && (
            <Badge variant="outline" className="bg-primary/10 text-primary">
              Ativo
            </Badge>
          )}
        </div>

        {isActive && positionId && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-2 w-full"
                onClick={(e) => {
                  e.stopPropagation();
                }}
              >
                <X className="h-4 w-4 mr-1" />
                {type === "lending" ? "Resgatar" : "Encerrar operação"}
              </Button>
            </AlertDialogTrigger>
            <ClosePositionDialog 
              positionId={positionId}
              type={type}
              symbol={symbol}
            />
          </AlertDialog>
        )}
      </CardContent>
    </Card>
  );
}
