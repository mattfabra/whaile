
import React, { useMemo } from "react";
import { useSwapPanelState } from "./useSwapPanelState";
import { SwapInputsAave } from "./SwapInputsAave";
import { SwapActionSection } from "./SwapActionSection";
import { TradeFormProps } from "../types";

interface SwapPanelContainerProps extends TradeFormProps {
  initialFromCrypto?: string;
  initialToCrypto?: string;
}

export const SwapPanelContainer: React.FC<SwapPanelContainerProps> = ({ onConfirm, initialFromCrypto, initialToCrypto }) => {
  const swapState = useSwapPanelState(onConfirm, initialFromCrypto, initialToCrypto);

  const usdValue = useMemo(() => {
    const p = swapState.prices.find(
      (x) => x.symbol.toUpperCase() === swapState.fromCrypto.toUpperCase(),
    );
    return (p?.price || 0) * swapState.parsedAmount;
  }, [swapState.prices, swapState.fromCrypto, swapState.parsedAmount]);

  return (
    <div className="w-full">
      <div className="space-y-4">
        <SwapInputsAave
          fromCrypto={swapState.fromCrypto}
          toCrypto={swapState.toCrypto}
          amount={swapState.amount}
          fromCryptoBalance={swapState.fromCryptoBalance}
          usdValue={usdValue}
          outputAmount={swapState.jupiterQuote?.outputAmount || 0}
          onAmountChange={swapState.handleAmountChange}
          onMaxClick={swapState.handleMaxClick}
          onSwitch={swapState.handleSwapCryptos}
          onFromCryptoChange={swapState.setFromCrypto}
          onToCryptoChange={swapState.setToCrypto}
        />
        <SwapActionSection
          parsedAmount={swapState.parsedAmount}
          fromCrypto={swapState.fromCrypto}
          toCrypto={swapState.toCrypto}
          isSufficientBalance={swapState.isSufficientBalance}
          fromCryptoPrice={swapState.fromCryptoPrice}
          toCryptoPrice={swapState.toCryptoPrice}
          prices={swapState.prices}
          referencePrices={swapState.referencePrices}
          onConfirm={swapState.handleConfirm}
          isLoading={swapState.isLoading}
          canCalculate={swapState.canCalculate}
          jupiterQuote={swapState.jupiterQuote}
          quoteError={swapState.quoteError}
        />
      </div>
    </div>
  );
};
