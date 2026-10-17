
import React, { useMemo } from "react";
import { useSwapPanelState } from "./useSwapPanelState";
import { SwapInputsAave } from "./SwapInputsAave";
import { SwapActionSection } from "./SwapActionSection";
import { TradeFormProps } from "../types";

interface SwapPanelContainerProps extends TradeFormProps {
  initialFromCrypto?: string;
}

export const SwapPanelContainer: React.FC<SwapPanelContainerProps> = ({ onConfirm, initialFromCrypto }) => {
  const swapState = useSwapPanelState(onConfirm, initialFromCrypto);

  const usdValue = useMemo(() => {
    return swapState.fromPriceUsd * swapState.parsedAmount;
  }, [swapState.fromPriceUsd, swapState.parsedAmount]);

  return (
    <div className="w-full">
      <div className="space-y-4">
        <SwapInputsAave
          fromCrypto={swapState.fromCrypto}
          toCrypto={swapState.toCrypto}
          selectedFromToken={swapState.fromToken}
          selectedToToken={swapState.toToken}
          outputUsdValue={swapState.toPriceUsd * (swapState.jupiterQuote?.outputAmount || 0)}
          amount={swapState.amount}
          fromCryptoBalance={swapState.fromCryptoBalance}
          usdValue={usdValue}
          outputAmount={swapState.jupiterQuote?.outputAmount || 0}
          onAmountChange={swapState.handleAmountChange}
          onMaxClick={swapState.handleMaxClick}
          onSwitch={swapState.handleSwapCryptos}
          onFromCryptoChange={swapState.selectFromToken}
          onToCryptoChange={swapState.selectToToken}
        />
        <SwapActionSection
          parsedAmount={swapState.parsedAmount}
          fromCrypto={swapState.fromCrypto}
          toCrypto={swapState.toCrypto}
          isSufficientBalance={swapState.isSufficientBalance}
          fromCryptoPrice={swapState.fromCryptoPrice}
          toCryptoPrice={swapState.toCryptoPrice}
          prices={swapState.prices}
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
