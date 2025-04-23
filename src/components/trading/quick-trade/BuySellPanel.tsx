
import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { CryptoSelector } from "./CryptoSelector";
import { PriceInfo } from "./PriceInfo";
import { TradeFormProps, TradeType } from "../types";
import { formatCurrency, parseFormattedNumber } from "../utils/formatters";

export const BuySellPanel: React.FC<TradeFormProps> = ({ onConfirm }) => {
  const [isBuying, setIsBuying] = useState(true);
  const [selectedCrypto, setSelectedCrypto] = useState<string>("BTC");
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);
  
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Get USDT balance
  const usdtAsset = assets.find(asset => asset.symbol.toUpperCase() === "USDT");
  const usdtBalance = usdtAsset?.amount || 0;
  
  // Get selected crypto balance and price
  const selectedAsset = assets.find(asset => 
    asset.symbol.toUpperCase() === selectedCrypto.toUpperCase()
  );
  const selectedCryptoBalance = selectedAsset?.amount || 0;
  
  const selectedPrice = prices.find(p => 
    p.symbol.toUpperCase() === selectedCrypto.toUpperCase()
  );
  const cryptoPrice = selectedPrice?.price || 0;
  
  // Handle amount change with Brazilian format
  const handleAmountChange = (value: string) => {
    // Allow empty string
    if (value === "") {
      setAmount("");
      setParsedAmount(0);
      return;
    }
    
    // Only allow numbers, comma and period
    if (!/^[0-9.,]*$/.test(value)) return;
    
    setAmount(value);
    
    // Parse the input value to a number
    const parsedValue = parseFormattedNumber(value);
    setParsedAmount(parsedValue);
  };
  
  // Check if balance is sufficient based on operation type
  useEffect(() => {
    if (parsedAmount <= 0) {
      setIsSufficientBalance(true);
      return;
    }
    
    if (isBuying) {
      // When buying, check if USDT balance is sufficient
      const costInUsdt = parsedAmount * cryptoPrice;
      setIsSufficientBalance(usdtBalance >= costInUsdt);
    } else {
      // When selling, check if crypto balance is sufficient
      setIsSufficientBalance(selectedCryptoBalance >= parsedAmount);
    }
  }, [parsedAmount, isBuying, usdtBalance, selectedCryptoBalance, cryptoPrice]);
  
  // Handle max button click
  const handleMaxClick = () => {
    if (isBuying && usdtBalance > 0 && cryptoPrice > 0) {
      // When buying, max is how much crypto we can buy with our USDT
      const maxCryptoAmount = usdtBalance / cryptoPrice;
      setAmount(formatCurrency(maxCryptoAmount, 8));
      setParsedAmount(maxCryptoAmount);
    } else if (!isBuying && selectedCryptoBalance > 0) {
      // When selling, max is all of our selected crypto
      setAmount(formatCurrency(selectedCryptoBalance, 8));
      setParsedAmount(selectedCryptoBalance);
    }
  };
  
  // Handle confirm button click
  const handleConfirm = () => {
    if (parsedAmount <= 0 || !isSufficientBalance || cryptoPrice <= 0) return;
    
    const tradeType: TradeType = isBuying ? "BUY" : "SELL";
    const fromCrypto = isBuying ? "USDT" : selectedCrypto;
    const toCrypto = isBuying ? selectedCrypto : "USDT";
    
    // Calculate amounts based on trade type
    const fromAmount = isBuying ? parsedAmount * cryptoPrice : parsedAmount;
    const toAmount = isBuying ? parsedAmount : parsedAmount * cryptoPrice;
    
    // Get available balance based on which asset we're spending
    const availableBalance = isBuying ? usdtBalance : selectedCryptoBalance;
    
    // Get names for display
    const fromCryptoName = isBuying ? "Tether" : selectedAsset?.name || selectedCrypto;
    const cryptoInfo = prices.find(p => p.symbol.toUpperCase() === selectedCrypto.toUpperCase());
    const toCryptoName = isBuying ? cryptoInfo?.name || selectedCrypto : "Tether";
    
    onConfirm({
      type: tradeType,
      fromCrypto,
      toCrypto,
      fromAmount,
      toAmount,
      price: cryptoPrice,
      fee: 0, // No fee for now
      availableBalance,
      fromCryptoName,
      toCryptoName
    });
  };
  
  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex justify-center space-x-2 mb-4">
          <Button
            variant={isBuying ? "default" : "outline"}
            onClick={() => setIsBuying(true)}
            className="w-1/2"
          >
            Comprar
          </Button>
          <Button
            variant={!isBuying ? "default" : "outline"}
            onClick={() => setIsBuying(false)}
            className="w-1/2"
          >
            Vender
          </Button>
        </div>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="crypto-selector">
              {isBuying ? "Quero comprar:" : "Quero vender:"}
            </Label>
            <CryptoSelector
              selectedCrypto={selectedCrypto}
              onSelectCrypto={setSelectedCrypto}
              excludeSymbols={["USDT"]} // Exclude USDT from options
            />
          </div>
          
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="amount">Quantidade</Label>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleMaxClick}
                className="h-6 px-2 text-xs"
              >
                MAX
              </Button>
            </div>
            <div className="mt-1.5">
              <Input
                id="amount"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="0,00"
                className="text-right"
              />
              <div className="flex justify-between mt-1 text-xs text-muted-foreground">
                <span>
                  Saldo disponível: {formatCurrency(
                    isBuying ? usdtBalance : selectedCryptoBalance,
                    isBuying ? 2 : 8
                  )} {isBuying ? "USDT" : selectedCrypto}
                </span>
              </div>
            </div>
          </div>
          
          {parsedAmount > 0 && (
            <PriceInfo 
              fromCrypto={isBuying ? "USDT" : selectedCrypto}
              toCrypto={isBuying ? selectedCrypto : "USDT"}
              amount={parsedAmount}
              prices={prices}
              type={isBuying ? "BUY" : "SELL"}
            />
          )}
          
          <Button 
            className="w-full" 
            disabled={parsedAmount <= 0 || !isSufficientBalance || cryptoPrice <= 0}
            onClick={handleConfirm}
          >
            {!isSufficientBalance 
              ? "Saldo insuficiente" 
              : isBuying 
                ? "Comprar " + selectedCrypto 
                : "Vender " + selectedCrypto}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
