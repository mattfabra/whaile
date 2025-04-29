
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface CryptoItemProps {
  symbol: string;
  name?: string;
  image?: string;
  price?: number;
  apy?: string;
  onClick: () => void;
  showPrice?: boolean;
  handleImageLoad: (symbol: string) => void;
  handleImageError: (symbol: string) => void;
  imageLoading: Record<string, boolean>;
}

export const CryptoItem: React.FC<CryptoItemProps> = ({
  symbol,
  name,
  image,
  price,
  apy,
  onClick,
  showPrice = true,
  handleImageLoad,
  handleImageError,
  imageLoading,
}) => {
  return (
    <div 
      className="flex items-center justify-between p-3 hover:bg-muted cursor-pointer"
      onClick={onClick}
    >
      <div className="flex items-center">
        <div className="w-6 h-6 mr-2 relative">
          {!image || imageLoading[symbol] !== false ? (
            <div className="absolute inset-0">
              <Skeleton className="w-6 h-6 rounded-full" />
            </div>
          ) : null}
          {image && (
            <img
              src={image}
              alt={symbol}
              className="w-6 h-6 rounded-full object-contain"
              style={{ opacity: imageLoading[symbol] === false ? 1 : 0 }}
              onLoad={() => handleImageLoad(symbol)}
              onError={() => handleImageError(symbol)}
            />
          )}
        </div>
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
