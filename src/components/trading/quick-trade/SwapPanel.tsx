
import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowDown, ArrowUp } from "lucide-react"; // Change to available icons
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { CryptoSelector } from "./CryptoSelector";
import { PriceInfo } from "./PriceInfo";
import { TradeFormProps } from "../types";
import { formatCurrency, parseFormattedNumber } from "../utils/formatters";

export const SwapPanel: React.FC<TradeFormProps> = ({ onConfirm }) => {
  const [fromCrypto, setFromCrypto] = useState<string>("ETH");
  const [toCrypto, setToCrypto] = useState<string>("BTC");
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);
  
  const { assets } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Get balances and prices
  const fromAsset = assets.find(asset => 
    asset.symbol.toUpperCase() === fromCrypto.toUpperCase()
  );
  const fromCryptoBalance = fromAsset?.amount || 0;
  
  const fromPrice = prices.find(p => 
    p.symbol.toUpperCase() === fromCrypto.toUpperCase()
  );
  const fromCryptoPrice = fromPrice?.price || 0;
  
  const toPrice = prices.find(p => 
    p.symbol.toUpperCase() === toCrypto.toUpperCase()
  );
  const toCryptoPrice = toPrice?.price || 0;
  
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
  
  // Check if balance is sufficient
  useEffect(() => {
    if (parsedAmount <= 0) {
      setIsSufficientBalance(true);
      return;
    }
    
    setIsSufficientBalance(fromCryptoBalance >= parsedAmount);
  }, [parsedAmount, fromCryptoBalance]);
  
  // Handle swap button click
  const handleSwapCryptos = () => {
    // Swap the selected cryptocurrencies
    const temp = fromCrypto;
    setFromCrypto(toCrypto);
    setToCrypto(temp);
    
    // Reset the amount input
    setAmount("");
    setParsedAmount(0);
  };
  
  // Handle max button click
  const handleMaxClick = () => {
    if (fromCryptoBalance > 0) {
      setAmount(formatCurrency(fromCryptoBalance, 8));
      setParsedAmount(fromCryptoBalance);
    }
  };
  
  // Handle confirm button click
  const handleConfirm = () => {
    if (parsedAmount <= 0 || !isSufficientBalance || 
        fromCryptoPrice <= 0 || toCryptoPrice <= 0) return;
    
    // Calculate the total value in USD and the amount to receive
    const totalValueInUsd = parsedAmount * fromCryptoPrice;
    const amountToReceive = totalValueInUsd / toCryptoPrice;
    
    // Get names for display
    const fromCryptoName = fromAsset?.name || fromCrypto;
    const toCryptoInfo = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase());
    const toCryptoName = toCryptoInfo?.name || toCrypto;
    
    onConfirm({
      type: "SWAP",
      fromCrypto,
      toCrypto,
      fromAmount: parsedAmount,
      toAmount: amountToReceive,
      price: fromCryptoPrice / toCryptoPrice, // Relative price
      fee: 0, // No fee for now
      availableBalance: fromCryptoBalance,
      fromCryptoName,
      toCryptoName
    });
  };
  
  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="space-y-4">
          <div>
            <Label htmlFor="from-crypto">De:</Label>
            <CryptoSelector
              selectedCrypto={fromCrypto}
              onSelectCrypto={setFromCrypto}
              excludeSymbols={[toCrypto]} // Exclude the "to" crypto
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
                  Saldo disponível: {formatCurrency(fromCryptoBalance, 8)} {fromCrypto}
                </span>
              </div>
            </div>
          </div>
          
          <div className="relative flex justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <Button
              variant="outline"
              size="icon"
              className="relative bg-background z-10 rounded-full"
              onClick={handleSwapCryptos}
            >
              <div className="flex flex-col">
                <ArrowUp className="h-3 w-3" />
                <ArrowDown className="h-3 w-3" />
              </div>
            </Button>
          </div>
          
          <div>
            <Label htmlFor="to-crypto">Para:</Label>
            <CryptoSelector
              selectedCrypto={toCrypto}
              onSelectCrypto={setToCrypto}
              excludeSymbols={[fromCrypto]} // Exclude the "from" crypto
            />
          </div>
          
          {parsedAmount > 0 && (
            <PriceInfo 
              fromCrypto={fromCrypto}
              toCrypto={toCrypto}
              amount={parsedAmount}
              prices={prices}
              type="SWAP"
            />
          )}
          
          <Button 
            className="w-full" 
            disabled={
              parsedAmount <= 0 || 
              !isSufficientBalance || 
              fromCryptoPrice <= 0 ||
              toCryptoPrice <= 0
            }
            onClick={handleConfirm}
          >
            {!isSufficientBalance 
              ? "Saldo insuficiente" 
              : `Trocar ${fromCrypto} por ${toCrypto}`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
