
import { useState, useEffect, useCallback, useMemo } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { formatCurrency, parseFormattedNumber } from "../utils/formatters";
import { TradeFormProps } from "../types";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import debounce from 'lodash/debounce';

export const useSwapPanelState = (onConfirm: TradeFormProps["onConfirm"], initialFromCrypto?: string) => {
  // Use initialFromCrypto if provided, otherwise empty string
  const [fromCrypto, setFromCrypto] = useState<string>(initialFromCrypto || "");
  const [toCrypto, setToCrypto] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);

  const { assets } = useWallet();
  const { prices, isLoading: isPricesLoading, refreshPrices } = useCryptoPrices();

  // Memoize these values to prevent unnecessary recalculations
  const fromAsset = useMemo(() => 
    fromCrypto ? assets.find(asset => asset.symbol.toUpperCase() === fromCrypto.toUpperCase()) : undefined,
    [assets, fromCrypto]
  );
  
  const fromCryptoBalance = fromAsset ? collateralManagementService.getAvailableBalance(fromAsset.symbol, fromAsset.amount) : 0;

  const fromPrice = useMemo(() => 
    fromCrypto ? prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase()) : undefined,
    [prices, fromCrypto]
  );
  
  const toPrice = useMemo(() => 
    toCrypto ? prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase()) : undefined,
    [prices, toCrypto]
  );
  
  const fromCryptoPrice = fromPrice?.price || 0;
  const toCryptoPrice = toPrice?.price || 0;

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

  // Only refresh prices when both cryptos are selected
  useEffect(() => {
    if (fromCrypto && toCrypto) {
      refreshPrices();
    }
  }, [fromCrypto, toCrypto, refreshPrices]);

  // Check if user has sufficient balance - only if all fields are provided
  useEffect(() => {
    if (!fromCrypto || parsedAmount <= 0) {
      setIsSufficientBalance(true);
      return;
    }
    setIsSufficientBalance(fromCryptoBalance >= parsedAmount);
  }, [parsedAmount, fromCryptoBalance, fromCrypto]);

  const handleSwapCryptos = useCallback(() => {
    if (fromCrypto && toCrypto) {
      setFromCrypto(toCrypto);
      setToCrypto(fromCrypto);
      setAmount("");
      setParsedAmount(0);
    }
  }, [fromCrypto, toCrypto]);

  const handleMaxClick = useCallback(() => {
    if (fromCrypto && fromCryptoBalance > 0) {
      const maxAvailableBalance = fromAsset ? collateralManagementService.getAvailableBalance(fromAsset.symbol, fromAsset.amount) : 0;
      setAmount(formatCurrency(maxAvailableBalance, 8));
      setParsedAmount(maxAvailableBalance);
    }
  }, [fromCryptoBalance, fromCrypto, fromAsset]);

  const handleConfirm = useCallback(() => {
    if (
      !fromCrypto ||
      !toCrypto ||
      parsedAmount <= 0 ||
      !isSufficientBalance ||
      fromCryptoPrice <= 0 ||
      toCryptoPrice <= 0
    )
      return;
      
    const totalValueInUsd = parsedAmount * fromCryptoPrice;
    const amountToReceive = totalValueInUsd / toCryptoPrice;
    const fromCryptoName = fromAsset?.name || fromCrypto;
    const toCryptoInfo = prices.find(
      p => p.symbol.toUpperCase() === toCrypto.toUpperCase()
    );
    const toCryptoName = toCryptoInfo?.name || toCrypto;

    onConfirm({
      type: "SWAP",
      fromCrypto,
      toCrypto,
      fromAmount: parsedAmount,
      toAmount: amountToReceive,
      price: fromCryptoPrice / toCryptoPrice,
      fee: 0,
      availableBalance: fromCryptoBalance,
      fromCryptoName,
      toCryptoName
    });
  }, [
    parsedAmount,
    isSufficientBalance,
    fromCryptoPrice,
    toCryptoPrice,
    fromCrypto,
    toCrypto,
    prices,
    fromCryptoBalance,
    fromAsset,
    onConfirm,
  ]);

  const isLoading = isPricesLoading || isCalculating;
  const canCalculate = Boolean(fromCrypto && toCrypto && parsedAmount > 0);

  return {
    fromCrypto, setFromCrypto,
    toCrypto, setToCrypto,
    amount, setAmount,
    parsedAmount,
    isSufficientBalance,
    fromCryptoBalance,
    prices,
    handleAmountChange,
    handleSwapCryptos,
    handleMaxClick,
    handleConfirm,
    fromCryptoPrice,
    toCryptoPrice,
    isLoading,
    canCalculate
  };
};
