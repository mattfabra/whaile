
import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { PriceInfo } from "./PriceInfo";
import { TradeFormProps } from "../types";
import { formatCurrency, parseFormattedNumber } from "../utils/formatters";
import { SwapCryptoSelector } from "./SwapCryptoSelector";
import { SwapAmountInput } from "./SwapAmountInput";
import { SwapSwitchButton } from "./SwapSwitchButton";
import { SwapSubmitButton } from "./SwapSubmitButton";

export const SwapPanel: React.FC<TradeFormProps> = ({ onConfirm }) => {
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

  const handleAmountChange = (value: string) => {
    if (value === "") {
      setAmount("");
      setParsedAmount(0);
      return;
    }
    if (!/^[0-9.,]*$/.test(value)) return;
    setAmount(value);
    const parsedValue = parseFormattedNumber(value);
    setParsedAmount(parsedValue);
  };

  useEffect(() => {
    if (parsedAmount <= 0) {
      setIsSufficientBalance(true);
      return;
    }
    setIsSufficientBalance(fromCryptoBalance >= parsedAmount);
  }, [parsedAmount, fromCryptoBalance]);

  const handleSwapCryptos = () => {
    setFromCrypto(toCrypto);
    setToCrypto(fromCrypto);
    setAmount("");
    setParsedAmount(0);
  };

  const handleMaxClick = () => {
    if (fromCryptoBalance > 0) {
      setAmount(formatCurrency(fromCryptoBalance, 8));
      setParsedAmount(fromCryptoBalance);
    }
  };

  const handleConfirm = () => {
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
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="space-y-4">
          <SwapCryptoSelector
            label="De:"
            value={fromCrypto}
            onChange={setFromCrypto}
            excludeSymbols={[toCrypto]}
          />
          <SwapAmountInput
            amount={amount}
            balance={fromCryptoBalance}
            onAmountChange={handleAmountChange}
            onMaxClick={handleMaxClick}
            cryptoSymbol={fromCrypto}
          />
          <SwapSwitchButton onClick={handleSwapCryptos} />
          <SwapCryptoSelector
            label="Para:"
            value={toCrypto}
            onChange={setToCrypto}
            excludeSymbols={[fromCrypto]}
          />
          {parsedAmount > 0 && (
            <PriceInfo
              fromCrypto={fromCrypto}
              toCrypto={toCrypto}
              amount={parsedAmount}
              prices={prices}
              type="SWAP"
            />
          )}
          <SwapSubmitButton
            disabled={
              parsedAmount <= 0 ||
              !isSufficientBalance ||
              fromCryptoPrice <= 0 ||
              toCryptoPrice <= 0
            }
            isSufficientBalance={isSufficientBalance}
            fromCrypto={fromCrypto}
            toCrypto={toCrypto}
            onClick={handleConfirm}
          />
        </div>
      </CardContent>
    </Card>
  );
};
