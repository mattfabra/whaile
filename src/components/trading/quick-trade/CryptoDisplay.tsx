
import React from "react";
import { CryptoPrice } from "@/services/crypto/types";
import { formatRelative } from "date-fns";
import { FavoriteButton } from "./FavoriteButton";

interface CryptoDisplayProps {
  selectedCrypto: string;
  getCryptoName: (symbol: string) => string;
  prices: CryptoPrice[];
  placeholderText: string;
  lastUpdate?: Date;
  onChangeClick?: () => void;
}

export const CryptoDisplay: React.FC<CryptoDisplayProps> = ({
  selectedCrypto,
  getCryptoName,
  prices,
  placeholderText,
  lastUpdate,
  onChangeClick
}) => {
  const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  const change24h = prices.find(c => c.symbol === selectedCrypto)?.change24h || 0;

  // Se não houver criptomoeda selecionada, exibir um botão "Select Crypto"
  if (!selectedCrypto) {
    return (
      <div 
        className="p-4 border rounded-md bg-muted/20 text-center cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={onChangeClick}
      >
        <p className="text-muted-foreground">
          {placeholderText || "Select Crypto"}
        </p>
      </div>
    );
  }

  // Se já houver uma criptomoeda selecionada, exibir os detalhes e tornar clicável
  return (
    <div 
      className="p-4 border rounded-md cursor-pointer hover:bg-muted/10 transition-colors"
      onClick={onChangeClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold">{selectedCrypto}</span>
          <span className="text-sm text-muted-foreground">{getCryptoName(selectedCrypto)}</span>
          <FavoriteButton symbol={selectedCrypto} className="ml-1" />
        </div>
        
        <div className="text-right">
          <div className="font-medium">${selectedPrice.toLocaleString()}</div>
          <div className={`text-xs ${change24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {change24h >= 0 ? '+' : ''}{change24h.toFixed(2)}%
          </div>
        </div>
      </div>
      {lastUpdate && (
        <div className="mt-1 text-xs text-muted-foreground text-right">
          Updated {formatRelative(lastUpdate, new Date())}
        </div>
      )}
    </div>
  );
};
