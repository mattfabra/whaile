
interface FormatCryptoBalanceResult {
  displayValue: string;
  exactValue: string;
  needsTooltip: boolean;
  hasTrailingZeros: boolean;
}

/**
 * Formats a crypto balance with intelligent decimal handling
 * @param value - The numeric value to format
 * @param maxDecimals - Maximum decimal places to show (default: 6)
 * @param integerThreshold - Threshold for treating as integer (default: 1e-6)
 */
export function formatCryptoBalance(
  value: number,
  maxDecimals: number = 6,
  integerThreshold: number = 1e-6
): FormatCryptoBalanceResult {
  const exactValue = value.toString();
  
  // Handle zero
  if (value === 0) {
    return {
      displayValue: '0',
      exactValue: '0',
      needsTooltip: false,
      hasTrailingZeros: false
    };
  }

  // Check if very close to an integer
  const rounded = Math.round(value);
  const isCloseToInteger = Math.abs(value - rounded) < integerThreshold;
  
  if (isCloseToInteger) {
    return {
      displayValue: rounded.toString(),
      exactValue,
      needsTooltip: value !== rounded,
      hasTrailingZeros: false
    };
  }

  // Format with max decimals and remove trailing zeros
  const formatted = value.toFixed(maxDecimals);
  const withoutTrailingZeros = formatted.replace(/\.?0+$/, '');
  
  // Check if we lost precision
  const formattedNumber = parseFloat(withoutTrailingZeros);
  const needsTooltip = Math.abs(value - formattedNumber) > 1e-10;

  return {
    displayValue: withoutTrailingZeros,
    exactValue,
    needsTooltip,
    hasTrailingZeros: formatted !== withoutTrailingZeros
  };
}

/**
 * Simple version that just returns the display string
 */
export function formatCryptoBalanceSimple(value: number, maxDecimals: number = 6): string {
  return formatCryptoBalance(value, maxDecimals).displayValue;
}

export const formatCurrency = (value: number, decimals: number = 2): string => {
  if (value === 0) return "0";
  
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }
  
  return value.toFixed(decimals);
};
