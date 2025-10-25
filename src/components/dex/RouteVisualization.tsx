import React from 'react';
import { RouteStep } from '@/types/contracts';
import { ArrowRight, TrendingDown, DollarSign } from 'lucide-react';
import { formatCurrency } from '@/utils/cryptoFormatters';

interface RouteVisualizationProps {
  steps: RouteStep[];
  confidence?: number;
}

export const RouteVisualization: React.FC<RouteVisualizationProps> = ({ 
  steps, 
  confidence 
}) => {
  if (!steps || steps.length === 0) return null;

  const isMultiHop = steps.length > 1;

  return (
    <div className="space-y-3">
      {/* Route Header */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground font-medium">
          {isMultiHop ? `Multi-Hop Route (${steps.length} swaps)` : 'Direct Swap'}
        </span>
        {confidence && (
          <span className="text-xs px-2 py-1 rounded-full bg-accent/30">
            {(confidence * 100).toFixed(0)}% confidence
          </span>
        )}
      </div>

      {/* Route Steps */}
      <div className="space-y-2">
        {steps.map((step, index) => (
          <div key={index}>
            {/* Step Card */}
            <div className="bg-accent/20 p-3 rounded-lg space-y-2">
              {/* Token Flow */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono bg-primary/10 px-2 py-1 rounded">
                    #{index + 1}
                  </span>
                  <span className="font-medium">{step.tokenIn}</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{step.tokenOut}</span>
                </div>
              </div>

              {/* Step Details */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-muted-foreground">Amount In</div>
                  <div className="font-medium">
                    {formatCurrency(parseFloat(step.amountIn), 6)} {step.tokenIn}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Amount Out</div>
                  <div className="font-medium">
                    {formatCurrency(parseFloat(step.amountOut), 6)} {step.tokenOut}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground flex items-center gap-1">
                    <TrendingDown className="h-3 w-3" />
                    Impact
                  </div>
                  <div className={`font-medium ${step.priceImpact > 3 ? 'text-destructive' : ''}`}>
                    {step.priceImpact.toFixed(2)}%
                  </div>
                </div>
              </div>

              {/* Fee */}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-border/30">
                <span className="text-muted-foreground flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />
                  Trading Fee
                </span>
                <span className="font-medium">
                  {formatCurrency(parseFloat(step.fee), 6)} {step.tokenIn}
                </span>
              </div>
            </div>

            {/* Arrow between steps */}
            {index < steps.length - 1 && (
              <div className="flex justify-center my-1">
                <ArrowRight className="h-4 w-4 text-muted-foreground rotate-90" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Multi-Hop Warning */}
      {isMultiHop && (
        <div className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 p-2 rounded">
          ℹ️ Multi-hop routes may have higher gas costs and cumulative slippage. Consider if a direct route becomes available.
        </div>
      )}
    </div>
  );
};
