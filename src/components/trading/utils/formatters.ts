/**
 * Formats a number as a Brazilian currency string.
 * @param value The number to format
 * @param decimals The number of decimal places to show
 * @returns Formatted string with commas as decimal separator and periods as thousands separator
 */
export const formatCurrency = (value: number, decimals: number = 2): string => {
  if (isNaN(value)) return "0,00";
  
  // Format with required decimal places
  const options = {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  };
  
  // Format with Brazilian locale (comma as decimal separator)
  return value.toLocaleString('pt-BR', options);
};

/**
 * Formats a number as USD currency
 */
export const formatUSD = (value: number): string => {
  if (isNaN(value)) return "$0.00";
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Parses a Brazilian formatted number string back to a number
 * @param value The string value to parse, potentially with commas and periods
 * @returns The parsed number
 */
export const parseFormattedNumber = (value: string): number => {
  if (!value) return 0;
  
  // Replace multiple consecutive commas or periods with a single one
  value = value.replace(/[.,]{2,}/g, (match) => match[0]);
  
  // Handle case with multiple decimal separators by keeping only the last one
  const commaCount = (value.match(/,/g) || []).length;
  const periodCount = (value.match(/\./g) || []).length;
  
  let cleanValue = value;
  
  if (commaCount > 0 || periodCount > 0) {
    // Determine which is the decimal separator based on the last one
    const lastCommaIndex = value.lastIndexOf(',');
    const lastPeriodIndex = value.lastIndexOf('.');
    
    if (lastCommaIndex > lastPeriodIndex) {
      // Comma is the decimal separator
      // Remove all periods and replace the last comma with a decimal point
      cleanValue = value.replace(/\./g, '').replace(/,/g, '.');
    } else {
      // Period is the decimal separator
      // Remove all commas
      cleanValue = value.replace(/,/g, '');
    }
  }
  
  // Parse to number
  return parseFloat(cleanValue) || 0;
};

/** Fee in basis points as a percentage (10 → "0,10%"). */
export const formatFeeBps = (bps: number): string => `${formatCurrency(bps / 100, 2)}%`;
