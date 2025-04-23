
import { useState, useEffect, useCallback, useMemo } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { formatCurrency, parseFormattedNumber } from "../utils/formatters";
import { TradeFormProps } from "../types";
import debounce from 'lodash/debounce';

export const useSwapPanelState = (onConfirm: TradeFormProps["onConfirm"]) => {
  const [fromCrypto, setFromCrypto] = useState<string>("ETH");
  const [toCrypto, setToCrypto] = useState<string>("BTC");
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);

  const { assets } = useWallet();
  const { prices, isLoading: isPricesLoading, refreshPrices } = useCryptoPrices();

  // Memoize these values to prevent unnecessary recalculations
  const fromAsset = useMemo(() => 
    assets.find(asset => asset.symbol.toUpperCase() === fromCrypto.toUpperCase()),
    [assets, fromCrypto]
  );
  
  const fromCryptoBalance = fromAsset?.amount || 0;

  const fromPrice = useMemo(() => 
    prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase()),
    [prices, fromCrypto]
  );
  
  const toPrice = useMemo(() => 
    prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase()),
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

  // When crypto selection changes, refresh prices to ensure we have the latest data
  useEffect(() => {
    refreshPrices();
  }, [fromCrypto, toCrypto, refreshPrices]);

  // Check if user has sufficient balance
  useEffect(() => {
    if (parsedAmount <= 0) {
      setIsSufficientBalance(true);
      return;
    }
    setIsSufficientBalance(fromCryptoBalance >= parsedAmount);
  }, [parsedAmount, fromCryptoBalance]);

  const handleSwapCryptos = useCallback(() => {
    setFromCrypto(toCrypto);
    setToCrypto(fromCrypto);
    setAmount("");
    setParsedAmount(0);
  }, [fromCrypto, toCrypto]);

  const handleMaxClick = useCallback(() => {
    if (fromCryptoBalance > 0) {
      setAmount(formatCurrency(fromCryptoBalance, 8));
      setParsedAmount(fromCryptoBalance);
    }
  }, [fromCryptoBalance]);

  const handleConfirm = useCallback(() => {
    if (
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
    isLoading
  };
};
