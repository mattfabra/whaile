
import React, { useMemo } from "react";
import { PriceInfoProps } from "../types";
import { formatCurrency } from "../utils/formatters";
import { Skeleton } from "@/components/ui/skeleton";

export const PriceInfo: React.FC<PriceInfoProps> = ({ 
  fromCrypto, 
  toCrypto, 
  amount, 
  prices,
  type,
  isLoading = false
}) => {
  const calculationResult = useMemo(() => {
    // Find prices for both cryptocurrencies
    const fromPrice = prices.find(p => 
      p.symbol.toUpperCase() === fromCrypto.toUpperCase()
    )?.price || 0;
    
    const toPrice = prices.find(p => 
      p.symbol.toUpperCase() === toCrypto.toUpperCase()
    )?.price || 0;
    
    if (fromPrice <= 0 || toPrice <= 0) {
      return {
        fromValue: 0,
        toValue: 0,
        rate: 0,
        rateFormatted: "0,00"
      };
    }
    
    let fromValue = 0;
    let toValue = 0;
    
    // Calculate based on trade type
    if (type === "BUY") {
      // When buying, amount is how much of toCrypto we want to buy
      toValue = amount;
      fromValue = amount * toPrice; // Cost in USDT
    } else if (type === "SELL") {
      // When selling, amount is how much of fromCrypto we're selling
      fromValue = amount;
      toValue = amount * fromPrice; // Value in USDT
    } else if (type === "SWAP") {
      // When swapping, amount is how much of fromCrypto we're swapping
      fromValue = amount;
      // Convert to USD then to the target crypto
      const valueInUsd = amount * fromPrice;
      toValue = valueInUsd / toPrice;
    }
    
    // Calculate the exchange rate
    let rate = 0;
    let rateDisplay = "";
    
    if (type === "BUY" || type === "SELL") {
      // For buy/sell, always show rate as USDT per crypto
      rate = toPrice;
      rateDisplay = `${formatCurrency(rate, 2)} ${fromCrypto}/${toCrypto}`;
    } else {
      // For swap, show rate as fromCrypto per toCrypto
      rate = fromPrice / toPrice;
      rateDisplay = `${formatCurrency(rate, 6)} ${fromCrypto}/${toCrypto}`;
    }
    
    return {
      fromValue,
      toValue,
      rate,
      rateFormatted: rateDisplay
    };
  }, [fromCrypto, toCrypto, amount, prices, type]);
  
  // Format decimal precision based on currency type
  const getDecimalPrecision = (symbol: string) => {
    return ["USDT", "USDC", "DAI", "BUSD"].includes(symbol.toUpperCase()) ? 2 : 8;
  };
  
  if (isLoading) {
    return (
      <div className="space-y-2 p-3 rounded-md bg-muted/50">
        <div className="flex justify-between">
          <Skeleton className="w-24 h-5" />
          <Skeleton className="w-32 h-5" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="w-24 h-5" />
          <Skeleton className="w-32 h-5" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="w-24 h-5" />
          <Skeleton className="w-40 h-5" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="w-16 h-5" />
          <Skeleton className="w-24 h-5" />
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-2 p-3 rounded-md bg-muted/50">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Você pagará:</span>
        <span>
          {formatCurrency(calculationResult.fromValue, getDecimalPrecision(fromCrypto))} {fromCrypto}
        </span>
      </div>
      
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Você receberá:</span>
        <span>
          {formatCurrency(calculationResult.toValue, getDecimalPrecision(toCrypto))} {toCrypto}
        </span>
      </div>
      
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Taxa de câmbio:</span>
        <span>{calculationResult.rateFormatted}</span>
      </div>
      
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Taxa:</span>
        <span>0,00 {fromCrypto}</span>
      </div>
    </div>
  );
};
