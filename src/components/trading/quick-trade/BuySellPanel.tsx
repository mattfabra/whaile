
import React, { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeFormProps, TradeType } from "../types";
import { parseFormattedNumber, formatCurrency } from "../utils/formatters";
import { BuySellInputs } from "./BuySellInputs";
import { BuySellActionSection } from "./BuySellActionSection";

export const BuySellPanel: React.FC<TradeFormProps> = ({ onConfirm }) => {
  const [isBuying, setIsBuying] = useState(true);
  const [selectedCrypto, setSelectedCrypto] = useState<string>("BTC");
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);

  const { assets } = useWallet();
  const { prices } = useCryptoPrices();

  const usdtAsset = assets.find(asset => asset.symbol.toUpperCase() === "USDT");
  const usdtBalance = usdtAsset?.amount || 0;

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
    if (isBuying) {
      const costInUsdt = parsedAmount * cryptoPrice;
      setIsSufficientBalance(usdtBalance >= costInUsdt);
    } else {
      setIsSufficientBalance(selectedCryptoBalance >= parsedAmount);
    }
  }, [parsedAmount, isBuying, usdtBalance, selectedCryptoBalance, cryptoPrice]);

  const handleMaxClick = () => {
    if (isBuying && usdtBalance > 0 && cryptoPrice > 0) {
      const maxCryptoAmount = usdtBalance / cryptoPrice;
      setAmount(formatCurrency(maxCryptoAmount, 8));
      setParsedAmount(maxCryptoAmount);
    } else if (!isBuying && selectedCryptoBalance > 0) {
      setAmount(formatCurrency(selectedCryptoBalance, 8));
      setParsedAmount(selectedCryptoBalance);
    }
  };

  const handleConfirm = () => {
    if (parsedAmount <= 0 || !isSufficientBalance || cryptoPrice <= 0) return;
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
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <div className="flex justify-center space-x-2 mb-4">
          <button
            className={`w-1/2 px-4 py-2 rounded ${isBuying ? "bg-primary text-white" : "bg-background border"}`}
            onClick={() => setIsBuying(true)}
            type="button"
          >
            Comprar
          </button>
          <button
            className={`w-1/2 px-4 py-2 rounded ${!isBuying ? "bg-primary text-white" : "bg-background border"}`}
            onClick={() => setIsBuying(false)}
            type="button"
          >
            Vender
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
        />
      </CardContent>
    </Card>
  );
};
