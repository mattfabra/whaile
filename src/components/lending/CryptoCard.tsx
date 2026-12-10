
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { getTokenAPY, getTokenAPR, getTokenLiquidity } from "@/services/crypto/lending";
import { Badge } from "@/components/ui/badge";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { X } from "lucide-react";
import { ClosePositionDialog } from "./ClosePositionDialog";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { useLanguage } from "@/contexts/LanguageContext";

interface CryptoCardProps {
  symbol: string;
  type: "lending" | "borrowing";
  isActive: boolean;
  onClick: () => void;
  positionId?: string;
}

export function CryptoCard({ symbol, type, isActive, onClick, positionId }: CryptoCardProps) {
  const { t } = useLanguage();
  // Get APY or APR based on type
  const rate = type === "lending" ? getTokenAPY(symbol) : getTokenAPR(symbol);
  const rateType = type === "lending" ? "APY" : "APR";
  const { prices } = useCryptoPrices();
  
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
            <CryptoLogo 
              symbol={symbol}
              image={tokenInfo?.image}
              size="md"
              className="mr-2"
            />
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
                {type === "lending" ? t("common.redeem") : t("common.closeOperation")}
              </Button>
            </AlertDialogTrigger>
            <ClosePositionDialog 
              positionId={positionId}
              type={type}
              symbol={symbol}
              onOpenChange={(open) => {}}
            />
          </AlertDialog>
        )}
      </CardContent>
    </Card>
  );
}
