
import React from "react";
import { Loader2 } from "lucide-react";
import { CryptoItem } from "./CryptoItem";
import { stakingConfig } from "../config";

interface CryptoPrice {
  symbol: string;
  name?: string;
  price?: number;
  image?: string;
}

interface CryptoDropdownListProps {
  isLoading: boolean;
  filteredCryptos: CryptoPrice[];
  onSelectCrypto: (symbol: string) => void;
  imageLoading: Record<string, boolean>;
  handleImageLoad: (symbol: string) => void;
  handleImageError: (symbol: string) => void;
}

export const CryptoDropdownList: React.FC<CryptoDropdownListProps> = ({
  isLoading,
  filteredCryptos,
  onSelectCrypto,
  imageLoading,
  handleImageLoad,
  handleImageError
}) => {
  // Function to get the APY for a cryptocurrency
  const getApy = (symbol: string): string => {
    const pool = stakingConfig.stakingPools.find(
      pool => pool.symbol.toUpperCase() === symbol.toUpperCase()
    );
    return pool ? pool.apy : "N/A";
  };

  if (isLoading) {
    return (
      <div className="p-4 text-center">
        <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground mt-2">Carregando...</p>
      </div>
    );
  }

  if (filteredCryptos.length === 0) {
    return (
      <div className="p-4 text-center text-sm text-muted-foreground">
        Nenhum ativo encontrado
      </div>
    );
  }

  return (
    <>
      {filteredCryptos.map((crypto) => (
        <CryptoItem
          key={crypto.symbol}
          symbol={crypto.symbol}
          name={crypto.name}
          image={crypto.image}
          price={crypto.price}
          apy={getApy(crypto.symbol)}
          onClick={() => onSelectCrypto(crypto.symbol)}
          handleImageLoad={handleImageLoad}
          handleImageError={handleImageError}
          imageLoading={imageLoading}
        />
      ))}
    </>
  );
};
