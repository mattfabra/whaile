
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
    // Check if user has enough USDT (direct check for USDT asset)
    const usdtAsset = assets.find(a => a.symbol.toUpperCase() === "USDT");
    const usdtBalance = usdtAsset ? usdtAsset.amount : 0;
    
    // Calculate total cost
    const totalCost = numAmount * selectedPrice;
    
    // Check if user has enough USDT balance
    return usdtBalance >= totalCost;
  } 
  else if (tradeType === "sell") {
    // Check if user has enough of the crypto
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    return userAsset ? userAsset.amount >= numAmount : false;
  }
  else if (tradeType === "swap" && targetCrypto) {
    // Check if user has enough of the source crypto
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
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
    // Check USDT balance directly
    const usdtAsset = assets.find(a => a.symbol.toUpperCase() === "USDT");
    const usdtBalance = usdtAsset ? usdtAsset.amount : 0;
    const totalCost = numAmount * selectedPrice;
    
    if (usdtBalance < totalCost) {
      return `Insufficient USDT balance. You need $${totalCost.toLocaleString()} but have $${usdtBalance.toLocaleString()}`;
    }
  } 
  else if (tradeType === "sell") {
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    if (!userAsset || userAsset.amount < numAmount) {
      const available = userAsset ? userAsset.amount : 0;
      return `Insufficient ${selectedCrypto}. You have ${available} but want to sell ${numAmount}`;
    }
  }
  else if (tradeType === "swap") {
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    if (!userAsset || userAsset.amount < numAmount) {
      const available = userAsset ? userAsset.amount : 0;
      return `Insufficient ${selectedCrypto}. You have ${available} but want to swap ${numAmount}`;
    }
    if (!targetCrypto) {
      return "Please select a target cryptocurrency";
    }
  }
  
  return "";
};
