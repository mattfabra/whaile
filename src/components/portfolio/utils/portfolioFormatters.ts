// USD formatter for portfolio values (proper en-US, no comma confusion).
// For BRL-primary display, use <MoneyDisplay /> from @/components/common/MoneyDisplay.
export const formatBrazilianCurrency = (value: number): string => {
  return `$${(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
