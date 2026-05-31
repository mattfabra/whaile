import React from 'react';
import { cn } from '@/lib/utils';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { formatMoneyDisplay } from '@/utils/moneyDisplay';

interface MoneyDisplayProps {
  /** USD value (always pass USD; BRL conversion happens internally) */
  value: number;
  /** Token symbol — stablecoins (USDC/USDT) flip to USD primary */
  symbol?: string;
  /** Override the rate (useful when parent already has it, avoids extra fetch) */
  rate?: number | null;
  /** Visual size of the primary value */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Stack secondary below instead of inline */
  stack?: boolean;
  className?: string;
  primaryClassName?: string;
  secondaryClassName?: string;
  /** Hide the secondary line entirely */
  hideSecondary?: boolean;
}

const SIZE_MAP: Record<NonNullable<MoneyDisplayProps['size']>, string> = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-lg',
  xl: 'text-2xl font-semibold',
};

export const MoneyDisplay: React.FC<MoneyDisplayProps> = ({
  value,
  symbol,
  rate: rateProp,
  size = 'md',
  stack = false,
  className,
  primaryClassName,
  secondaryClassName,
  hideSecondary = false,
}) => {
  const { rate: hookRate } = useUsdBrlRate();
  const rate = rateProp !== undefined ? rateProp : hookRate;
  const { primary, secondary } = formatMoneyDisplay(value, { symbol, rate });

  return (
    <span
      className={cn(
        stack ? 'flex flex-col items-end leading-tight' : 'inline-flex items-baseline gap-1',
        className
      )}
    >
      <span className={cn(SIZE_MAP[size], 'text-foreground font-medium', primaryClassName)}>
        {primary}
      </span>
      {!hideSecondary && secondary && (
        <span className={cn('text-xs text-muted-foreground', secondaryClassName)}>
          {secondary}
        </span>
      )}
    </span>
  );
};
