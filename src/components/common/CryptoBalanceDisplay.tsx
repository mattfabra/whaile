
import { displayAssetTicker } from "@/lib/assetDisplay";
import React from "react";
import { formatCryptoBalance } from "@/utils/cryptoFormatters";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface CryptoBalanceDisplayProps {
  value: number;
  symbol?: string;
  maxDecimals?: number;
  className?: string;
  showSymbol?: boolean;
  symbolPosition?: "before" | "after";
}

export const CryptoBalanceDisplay: React.FC<CryptoBalanceDisplayProps> = ({
  value,
  symbol = "",
  maxDecimals = 6,
  className = "",
  showSymbol = true,
  symbolPosition = "after"
}) => {
  const { displayValue, exactValue, needsTooltip } = formatCryptoBalance(value, maxDecimals);
  
  const symbolText = showSymbol && symbol ? ` ${displayAssetTicker(symbol)}` : "";
  const beforeSymbol = symbolPosition === "before" && symbolText;
  const afterSymbol = symbolPosition === "after" && symbolText;

  const content = (
    <span className={className}>
      {beforeSymbol}
      {displayValue}
      {afterSymbol}
    </span>
  );

  if (!needsTooltip) {
    return content;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="cursor-help">
            {content}
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">
            Valor exato: {exactValue}{symbolText}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
