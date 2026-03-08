
import React, { useMemo } from "react";
import { PriceInfoProps } from "../types";
import { formatCurrency } from "../utils/formatters";
import { Skeleton } from "@/components/ui/skeleton";
import { QuoteResult } from "@/services/solana/jupiterService";

interface ExtendedPriceInfoProps extends PriceInfoProps {
  jupiterQuote?: QuoteResult | null;
}

export const PriceInfo: React.FC<ExtendedPriceInfoProps> = ({ 
  fromCrypto, 
  toCrypto, 
  amount, 
  prices,
  type,
  isLoading = false,
  jupiterQuote = null,
}) => {
  const calculationResult = useMemo(() => {
    // If we have a Jupiter quote, use it directly
    if (jupiterQuote && type === "SWAP") {
      const rate = jupiterQuote.inputAmount / jupiterQuote.outputAmount;
      return {
        fromValue: jupiterQuote.inputAmount,
        toValue: jupiterQuote.outputAmount,
        rate,
        rateFormatted: `${formatCurrency(rate, 6)} ${fromCrypto}/${toCrypto}`,
        fee: jupiterQuote.fee,
        priceImpact: jupiterQuote.priceImpact,
        minimumReceived: jupiterQuote.minimumReceived,
        route: jupiterQuote.route,
        isJupiter: true,
      };
    }

    // Fallback: Find prices for both cryptocurrencies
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
        rateFormatted: "0,00",
        fee: 0,
        priceImpact: 0,
        minimumReceived: 0,
        route: [],
        isJupiter: false,
      };
    }
    
    let fromValue = 0;
    let toValue = 0;
    
    if (type === "BUY") {
      toValue = amount;
      fromValue = amount * toPrice;
    } else if (type === "SELL") {
      fromValue = amount;
      toValue = amount * fromPrice;
    } else if (type === "SWAP") {
      fromValue = amount;
      const valueInUsd = amount * fromPrice;
      toValue = valueInUsd / toPrice;
    }
    
    let rate = 0;
    let rateDisplay = "";
    
    if (type === "BUY" || type === "SELL") {
      rate = toPrice;
      rateDisplay = `${formatCurrency(rate, 2)} ${fromCrypto}/${toCrypto}`;
    } else {
      rate = fromPrice / toPrice;
      rateDisplay = `${formatCurrency(rate, 6)} ${fromCrypto}/${toCrypto}`;
    }
    
    return {
      fromValue,
      toValue,
      rate,
      rateFormatted: rateDisplay,
      fee: 0,
      priceImpact: 0,
      minimumReceived: 0,
      route: [],
      isJupiter: false,
    };
  }, [fromCrypto, toCrypto, amount, prices, type, jupiterQuote]);
  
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
        <span className="text-muted-foreground">Taxa da transação:</span>
        <span>
          {calculationResult.fee > 0 
            ? `${formatCurrency(calculationResult.fee, 6)} ${fromCrypto}`
            : `0,00 ${fromCrypto}`
          }
        </span>
      </div>

      {calculationResult.isJupiter && calculationResult.priceImpact > 0 && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Margem de variação do preço:</span>
          <span className={calculationResult.priceImpact > 1 ? 'text-destructive' : ''}>
            {calculationResult.priceImpact.toFixed(2)}%
          </span>
        </div>
      )}

      {calculationResult.isJupiter && calculationResult.minimumReceived > 0 && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Mínimo a receber:</span>
          <span>
            {formatCurrency(calculationResult.minimumReceived, getDecimalPrecision(toCrypto))} {toCrypto}
          </span>
        </div>
      )}

      {calculationResult.isJupiter && calculationResult.route.length > 0 && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Via:</span>
          <span className="text-xs text-muted-foreground">
            {calculationResult.route.join(' → ')}
          </span>
        </div>
      )}
    </div>
  );
};
