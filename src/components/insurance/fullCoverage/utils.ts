
export const calculatePremiums = (coverageAmount: string) => {
  if (!coverageAmount || isNaN(Number(coverageAmount)) || Number(coverageAmount) <= 0) {
    return {
      blockchain: "0.00",
      p2p: "0.00",
      discount: "0.00",
      total: "0.00",
      discountPercent: "10",
    };
  }

  const amount = Number(coverageAmount);
  
  // Calculate each premium
  const blockchainAmount = amount * 0.05; // 5%
  const p2pAmount = amount * 0.03; // 3%
  const subtotal = blockchainAmount + p2pAmount;
  const discountPercent = 10; // 10%
  const discountAmount = subtotal * (discountPercent / 100);
  const total = subtotal - discountAmount;
  
  return {
    blockchain: blockchainAmount.toFixed(2),
    p2p: p2pAmount.toFixed(2),
    discount: discountAmount.toFixed(2),
    total: total.toFixed(2),
    discountPercent: discountPercent.toString(),
  };
};
