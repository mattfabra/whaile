
import React from "react";
import { PencilIcon } from "lucide-react";
import { CryptoPrice } from "@/services/crypto/types";
import { Button } from "@/components/ui/button";

interface CryptoDisplayProps {
  selectedCrypto: string;
  getCryptoName: (symbol: string) => string;
  prices: CryptoPrice[];
  placeholderText: string;
  onChangeClick?: () => void;
}

export const CryptoDisplay: React.FC<CryptoDisplayProps> = ({
  selectedCrypto,
  getCryptoName,
  prices,
  placeholderText,
  onChangeClick
}) => {
  const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  const change24h = prices.find(c => c.symbol === selectedCrypto)?.change24h || 0;

  if (!selectedCrypto) {
    return (
      <div className="p-4 border rounded-md bg-muted/20 text-center">
        <p className="text-muted-foreground">{placeholderText}</p>
      </div>
    );
  }

  return (
    <div className="p-4 border rounded-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold">{selectedCrypto}</span>
          <span className="text-sm text-muted-foreground">{getCryptoName(selectedCrypto)}</span>
          
          {onChangeClick && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={onChangeClick}
              className="h-7 px-2 ml-2"
            >
              <PencilIcon className="h-4 w-4" />
              <span className="sr-only">Change</span>
            </Button>
          )}
        </div>
        
        <div className="text-right">
          <div className="font-medium">${selectedPrice.toLocaleString()}</div>
          <div className={`text-xs ${change24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {change24h >= 0 ? '+' : ''}{change24h}%
          </div>
        </div>
      </div>
    </div>
  );
};
