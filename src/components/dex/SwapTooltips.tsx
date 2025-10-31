import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Info } from 'lucide-react';

export const PriceImpactTooltip: React.FC = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p className="text-sm">
          The difference between the market price and the estimated price due to trade size.
          High price impact means your trade is moving the market significantly.
        </p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export const SlippageTooltip: React.FC = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p className="text-sm">
          The maximum difference between your expected price and execution price.
          Your transaction will revert if the price moves unfavorably by more than this percentage.
        </p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export const MinimumReceivedTooltip: React.FC = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p className="text-sm">
          The minimum amount you'll receive after slippage tolerance.
          If the actual amount is less, your transaction will fail to protect you from excessive slippage.
        </p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export const LiquidityPoolTooltip: React.FC = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p className="text-sm">
          Liquidity pools enable decentralized trading by allowing users to pool their tokens.
          Liquidity providers earn fees from trades executed in the pool.
        </p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export const APYTooltip: React.FC = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p className="text-sm">
          Annual Percentage Yield - The estimated yearly return from trading fees.
          APY varies based on trading volume and your share of the pool.
        </p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export const ImpermanentLossTooltip: React.FC = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        <p className="text-sm">
          Impermanent loss occurs when the price ratio of tokens in a pool changes.
          You may end up with less value than if you had just held the tokens.
          Fees earned can offset this loss over time.
        </p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);
