
export function calculatePremiums(amount: string) {
  if (!amount || isNaN(Number(amount))) {
    return {
      blockchain: "0.00",
      p2p: "0.00",
      discount: "0.00",
      total: "0.00"
    };
  }
  
  const numAmount = Number(amount);
  const blockchainRate = 0.05; // 5%
  const p2pRate = 0.03; // 3%
  const discountPercent = 0.10; // 10% discount
  
  const blockchainPremium = numAmount * blockchainRate;
  const p2pPremium = numAmount * p2pRate;
  const combinedBeforeDiscount = blockchainPremium + p2pPremium;
  const discountAmount = combinedBeforeDiscount * discountPercent;
  const finalTotal = combinedBeforeDiscount - discountAmount;
  
  return {
    blockchain: blockchainPremium.toFixed(2),
    p2p: p2pPremium.toFixed(2),
    discount: discountAmount.toFixed(2),
    total: finalTotal.toFixed(2)
  };
}
