
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useSwapPanelState } from "./useSwapPanelState";
import { SwapInputs } from "./SwapInputs";
import { SwapActionSection } from "./SwapActionSection";
import { TradeFormProps } from "../types";

interface SwapPanelContainerProps extends TradeFormProps {
  initialFromCrypto?: string;
}

export const SwapPanelContainer: React.FC<SwapPanelContainerProps> = ({ onConfirm, initialFromCrypto }) => {
  const swapState = useSwapPanelState(onConfirm, initialFromCrypto);

  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        <SwapInputs
          fromCrypto={swapState.fromCrypto}
          toCrypto={swapState.toCrypto}
          amount={swapState.amount}
          onFromCryptoChange={swapState.setFromCrypto}
          onToCryptoChange={swapState.setToCrypto}
          onAmountChange={swapState.handleAmountChange}
          onMaxClick={swapState.handleMaxClick}
          onSwitch={swapState.handleSwapCryptos}
          fromCryptoBalance={swapState.fromCryptoBalance}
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
      </CardContent>
    </Card>
  );
};
