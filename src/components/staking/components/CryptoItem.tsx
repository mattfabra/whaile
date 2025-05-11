
import React from "react";
import { CryptoLogo } from "@/components/common/CryptoLogo";

interface CryptoItemProps {
  symbol: string;
  name?: string;
  image?: string;
  price?: number;
  apy?: string;
  onClick: () => void;
  showPrice?: boolean;
  // Add the missing props
  handleImageLoad?: (symbol: string) => void;
  handleImageError?: (symbol: string) => void;
  imageLoading?: Record<string, boolean>;
}

export const CryptoItem: React.FC<CryptoItemProps> = ({
  symbol,
  name,
  image,
  price,
  apy,
  onClick,
  showPrice = true,
  // Include the new props with defaults
  handleImageLoad,
  handleImageError,
  imageLoading
}) => {
  return (
    <div 
      className="flex items-center justify-between p-3 hover:bg-muted cursor-pointer"
      onClick={onClick}
    >
      <div className="flex items-center">
        <CryptoLogo 
          symbol={symbol} 
          image={image} 
          className="mr-2"
        />
        <div>
          <div className="font-medium mr-2">{symbol}</div>
          {name && (
            <div className="text-xs text-muted-foreground">
              {name}
            </div>
          )}
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {apy && (
          <span className="text-success">{apy}</span>
        )}
        {showPrice && price && (
          <div className="text-xs text-muted-foreground">
            ${price.toLocaleString()}
          </div>
        )}
      </div>
    </div>
  );
};
