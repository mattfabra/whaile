
import { useState, useEffect, useCallback } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { formatCurrency, parseFormattedNumber } from "../utils/formatters";
import { TradeFormProps } from "../types";

export const useSwapPanelState = (onConfirm: TradeFormProps["onConfirm"]) => {
  const [fromCrypto, setFromCrypto] = useState<string>("ETH");
  const [toCrypto, setToCrypto] = useState<string>("BTC");
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);

  const { assets } = useWallet();
  const { prices } = useCryptoPrices();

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

  const handleAmountChange = useCallback((value: string) => {
    if (value === "") {
      setAmount("");
      setParsedAmount(0);
      return;
    }
    if (!/^[0-9.,]*$/.test(value)) return;
    setAmount(value);
    const parsedValue = parseFormattedNumber(value);
    setParsedAmount(parsedValue);
  }, []);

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
  };
};
