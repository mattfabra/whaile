
import React from "react";
import { Button } from "@/components/ui/button";
import { PencilIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { stakingConfig } from "../config";

interface CryptoPrice {
  symbol: string;
  name?: string;
  price?: number;
  image?: string;
}

interface CryptoDisplayProps {
  selectedCrypto: string;
  getCryptoName: (symbol: string) => string;
  prices: CryptoPrice[];
  placeholderText: string;
  onChangeClick: () => void;
}

export const CryptoDisplay: React.FC<CryptoDisplayProps> = ({
  selectedCrypto,
  getCryptoName,
  prices,
  placeholderText,
  onChangeClick
}) => {
  // Find the selected crypto in the prices array
  const cryptoData = prices.find(p => p.symbol === selectedCrypto);
  
  // Get the APY for the selected crypto
  const getApy = (symbol: string): string => {
    const pool = stakingConfig.stakingPools.find(
      pool => pool.symbol.toUpperCase() === symbol.toUpperCase()
    );
    return pool ? pool.apy : "N/A";
  };
  
  return (
    <div className="flex items-center justify-between p-3 bg-muted rounded-md">
      <div className="flex items-center flex-1">
        {selectedCrypto ? (
          <>
            {cryptoData?.image && (
              <img
                src={cryptoData.image}
                alt={selectedCrypto}
                className="w-6 h-6 mr-2 rounded-full"
              />
            )}
            <div className="flex flex-col">
              <div className="font-medium">{selectedCrypto}</div>
              <div className="text-xs text-muted-foreground">
                {getCryptoName(selectedCrypto)}
              </div>
            </div>
            <Badge variant="outline" className="ml-2 text-success text-xs">
              {getApy(selectedCrypto)} APY
            </Badge>
          </>
        ) : (
          <div className="text-muted-foreground">{placeholderText}</div>
        )}
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={onChangeClick}
        className="h-8 px-2"
      >
        <PencilIcon className="h-4 w-4" />
      </Button>
    </div>
  );
};
