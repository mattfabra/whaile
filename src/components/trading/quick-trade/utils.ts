
export const formatDate = (date: Date) => {
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
};

// Improved function for transaction validation with proper handling of exact balances
export const validateTransaction = (
  selectedCrypto: string,
  amount: string,
  tradeType: "buy" | "sell" | "swap",
  targetCrypto: string,
  balance: number,
  assets: { symbol: string; amount: number }[],
  prices: { symbol: string; price: number }[]
) => {
  if (!selectedCrypto || !amount) return false;
  
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) return false;
  
  const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  
  if (tradeType === "buy") {
    // Find the USDT asset directly
    const usdtAsset = assets.find(a => a.symbol.toUpperCase() === "USDT");
    if (!usdtAsset) return false;
    
    // Calculate total cost with high precision to avoid floating point issues
    const totalCost = parseFloat((numAmount * selectedPrice).toFixed(8));
    
    // Use >= instead of > to allow exact balance purchases
    return usdtAsset.amount >= totalCost;
  } 
  else if (tradeType === "sell") {
    // Check if user has enough crypto to sell
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    // Use >= to allow exact amount sales
    return userAsset ? userAsset.amount >= numAmount : false;
  }
  else if (tradeType === "swap" && targetCrypto) {
    // Check if user has enough of the source crypto
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    // Use >= to allow exact amount swaps
    return userAsset ? userAsset.amount >= numAmount : false;
  }
  
  return false;
};

export const getErrorMessage = (
  selectedCrypto: string,
  amount: string,
  tradeType: "buy" | "sell" | "swap",
  targetCrypto: string,
  balance: number,
  assets: { symbol: string; amount: number }[],
  prices: { symbol: string; price: number }[]
) => {
  if (!selectedCrypto || !amount) return "Please select a cryptocurrency and enter an amount";
  
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) return "Please enter a valid amount";
  
  const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  
  if (tradeType === "buy") {
    // Get USDT balance directly
    const usdtAsset = assets.find(a => a.symbol.toUpperCase() === "USDT");
    const usdtBalance = usdtAsset ? usdtAsset.amount : 0;
    
    // Calculate total cost with high precision to avoid floating point errors
    const totalCost = parseFloat((numAmount * selectedPrice).toFixed(8));
    
    // Add a tiny buffer (0.000001) to account for potential floating point comparison issues
    if (usdtBalance + 0.000001 < totalCost) {
      return `Insufficient USDT balance. You need $${totalCost.toFixed(2)} but have $${usdtBalance.toFixed(2)}`;
    }
  } 
  else if (tradeType === "sell") {
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    // Add a tiny buffer for floating point comparison
    if (!userAsset || userAsset.amount + 0.000001 < numAmount) {
      const available = userAsset ? userAsset.amount.toFixed(8) : 0;
      return `Insufficient ${selectedCrypto}. You have ${available} but want to sell ${numAmount}`;
    }
  }
  else if (tradeType === "swap") {
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    // Add a tiny buffer for floating point comparison
    if (!userAsset || userAsset.amount + 0.000001 < numAmount) {
      const available = userAsset ? userAsset.amount.toFixed(8) : 0;
      return `Insufficient ${selectedCrypto}. You have ${available} but want to swap ${numAmount}`;
    }
    if (!targetCrypto) {
      return "Please select a target cryptocurrency";
    }
  }
  
  return "";
};
