// Portfolio currency formatting — uses USD symbol with pt-BR decimal style ($5,21)
export const formatBrazilianCurrency = (value: number): string => {
  return `$${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
