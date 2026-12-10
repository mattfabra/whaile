
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeFormProps, TradeType } from "../types";
import { parseFormattedNumber, formatCurrency } from "../utils/formatters";
import { BuySellInputs } from "./BuySellInputs";
import { BuySellActionSection } from "./BuySellActionSection";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import debounce from 'lodash/debounce';
import { useLanguage } from "@/contexts/LanguageContext";

export const BuySellPanel: React.FC<TradeFormProps> = ({ onConfirm }) => {
  const { t } = useLanguage();
  const [isBuying, setIsBuying] = useState(true);
  // REMOVED preset selection - use empty string instead
  const [selectedCrypto, setSelectedCrypto] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);

  const { assets } = useWallet();
  const { prices, isLoading: isPricesLoading, refreshPrices } = useCryptoPrices();

  // Memoize these values to prevent unnecessary recalculations
  const usdtAsset = useMemo(() => 
    assets.find(asset => asset.symbol.toUpperCase() === "USDT"), 
    [assets]
  );
  
  const selectedAsset = useMemo(() => 
    selectedCrypto ? assets.find(asset => asset.symbol.toUpperCase() === selectedCrypto.toUpperCase()) : undefined,
    [assets, selectedCrypto]
  );

  const usdtBalance = usdtAsset ? collateralManagementService.getAvailableBalance("USDT", usdtAsset.amount) : 0;
  const selectedCryptoBalance = selectedAsset ? collateralManagementService.getAvailableBalance(selectedAsset.symbol, selectedAsset.amount) : 0;

  const selectedPrice = useMemo(() => 
    selectedCrypto ? prices.find(p => p.symbol.toUpperCase() === selectedCrypto.toUpperCase()) : undefined,
    [prices, selectedCrypto]
  );
  
  const cryptoPrice = selectedPrice?.price || 0;
  
  // Create a debounced version of the amount change handler
  const debouncedAmountChange = useCallback(
    debounce((value: string) => {
      if (value === "") {
        setParsedAmount(0);
        setIsCalculating(false);
        return;
      }
      
      if (!/^[0-9.,]*$/.test(value)) {
        setIsCalculating(false);
        return;
      }
      
      const parsedValue = parseFormattedNumber(value);
      setParsedAmount(parsedValue);
      setIsCalculating(false);
    }, 300),
    []
  );

  // Handle amount change with debounce
  const handleAmountChange = useCallback((value: string) => {
    setAmount(value);
    setIsCalculating(true);
    debouncedAmountChange(value);
  }, [debouncedAmountChange]);

  // Only refresh prices when crypto is selected
  useEffect(() => {
    if (selectedCrypto) {
      refreshPrices();
    }
  }, [selectedCrypto, refreshPrices]);

  // Check if user has sufficient balance - only when necessary values are present
  useEffect(() => {
    if (parsedAmount <= 0 || !selectedCrypto) {
      setIsSufficientBalance(true);
      return;
    }
    
    if (isBuying) {
      const costInUsdt = parsedAmount * cryptoPrice;
      setIsSufficientBalance(usdtBalance >= costInUsdt);
    } else {
      setIsSufficientBalance(selectedCryptoBalance >= parsedAmount);
    }
  }, [parsedAmount, isBuying, usdtBalance, selectedCryptoBalance, cryptoPrice, selectedCrypto]);

  const handleMaxClick = useCallback(() => {
    if (isBuying && usdtBalance > 0 && cryptoPrice > 0 && selectedCrypto) {
      const maxCryptoAmount = usdtBalance / cryptoPrice;
      setAmount(formatCurrency(maxCryptoAmount, 8));
      setParsedAmount(maxCryptoAmount);
    } else if (!isBuying && selectedCryptoBalance > 0 && selectedCrypto) {
      setAmount(formatCurrency(selectedCryptoBalance, 8));
      setParsedAmount(selectedCryptoBalance);
    }
  }, [isBuying, usdtBalance, cryptoPrice, selectedCryptoBalance, selectedCrypto]);

  const handleConfirm = useCallback(() => {
    if (!selectedCrypto || parsedAmount <= 0 || !isSufficientBalance || cryptoPrice <= 0) return;
    
    const tradeType: TradeType = isBuying ? "BUY" : "SELL";
    const fromCrypto = isBuying ? "USDT" : selectedCrypto;
    const toCrypto = isBuying ? selectedCrypto : "USDT";
    const fromAmount = isBuying ? parsedAmount * cryptoPrice : parsedAmount;
    const toAmount = isBuying ? parsedAmount : parsedAmount * cryptoPrice;
    const availableBalance = isBuying ? usdtBalance : selectedCryptoBalance;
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
      fee: 0,
      availableBalance,
      fromCryptoName,
      toCryptoName
    });
  }, [
    parsedAmount,
    isSufficientBalance,
    cryptoPrice,
    isBuying,
    selectedCrypto,
    usdtBalance,
    selectedCryptoBalance,
    selectedAsset,
    prices,
    onConfirm
  ]);

  const isLoading = isPricesLoading || isCalculating;
  const canCalculate = Boolean(selectedCrypto && parsedAmount > 0);

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex justify-center space-x-2 mb-4">
          <button
            className={`w-1/2 px-4 py-2 rounded ${isBuying ? "bg-primary text-primary-foreground" : "bg-background border"}`}
            onClick={() => setIsBuying(true)}
            type="button"
          >
            {t("common.buy")}
          </button>
          <button
            className={`w-1/2 px-4 py-2 rounded ${!isBuying ? "bg-primary text-primary-foreground" : "bg-background border"}`}
            onClick={() => setIsBuying(false)}
            type="button"
          >
            {t("common.sell")}
          </button>
        </div>

        <BuySellInputs
          isBuying={isBuying}
          amount={amount}
          setAmount={handleAmountChange}
          onMaxClick={handleMaxClick}
          selectedCrypto={selectedCrypto}
          setSelectedCrypto={setSelectedCrypto}
          fromBalance={isBuying ? usdtBalance : selectedCryptoBalance}
        />

        <BuySellActionSection
          parsedAmount={parsedAmount}
          isBuying={isBuying}
          selectedCrypto={selectedCrypto}
          isSufficientBalance={isSufficientBalance}
          cryptoPrice={cryptoPrice}
          prices={prices}
          onConfirm={handleConfirm}
          isLoading={isLoading}
          canCalculate={canCalculate}
        />
      </CardContent>
    </Card>
  );
};
