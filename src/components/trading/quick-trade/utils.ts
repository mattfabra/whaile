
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
  
  // Parse amount with fixed precision to avoid floating point issues
  const numAmount = parseFloat(parseFloat(amount).toFixed(8));
  if (isNaN(numAmount) || numAmount <= 0) return false;
  
  const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  
  if (tradeType === "buy") {
    // Use USDT directly from assets
    const usdtAsset = assets.find(a => a.symbol.toUpperCase() === "USDT");
    if (!usdtAsset) return false;
    
    // Calculate total cost with high precision to avoid floating point issues
    // Use toFixed(8) to ensure consistent precision
    const totalCost = parseFloat((numAmount * selectedPrice).toFixed(8));
    
    // Format both balances to same precision before comparison to avoid floating point errors
    const formattedUsdtBalance = parseFloat(usdtAsset.amount.toFixed(8));
    const formattedTotalCost = parseFloat(totalCost.toFixed(8));
    
    // Debug log for precision issues
    console.log("Validation check:", {
      usdtBalance: usdtAsset.amount,
      formattedUsdtBalance,
      totalCost,
      formattedTotalCost,
      diff: formattedUsdtBalance - formattedTotalCost,
      isValid: formattedUsdtBalance >= formattedTotalCost
    });
    
    // Use >= to allow exact balance purchases, with both values properly formatted
    return formattedUsdtBalance >= formattedTotalCost;
  } 
  else if (tradeType === "sell") {
    // Check if user has enough crypto to sell
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    if (!userAsset) return false;
    
    // Format both values to same precision before comparison
    const formattedAssetAmount = parseFloat(userAsset.amount.toFixed(8));
    const formattedNumAmount = parseFloat(numAmount.toFixed(8));
    
    // Debug log
    console.log("Sell validation:", {
      assetAmount: userAsset.amount,
      formattedAssetAmount,
      numAmount,
      formattedNumAmount,
      diff: formattedAssetAmount - formattedNumAmount,
      isValid: formattedAssetAmount >= formattedNumAmount
    });
    
    return formattedAssetAmount >= formattedNumAmount;
  }
  else if (tradeType === "swap" && targetCrypto) {
    // Check if user has enough of the source crypto
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    if (!userAsset) return false;
    
    // Format both values to same precision before comparison
    const formattedAssetAmount = parseFloat(userAsset.amount.toFixed(8));
    const formattedNumAmount = parseFloat(numAmount.toFixed(8));
    
    // Debug log
    console.log("Swap validation:", {
      assetAmount: userAsset.amount,
      formattedAssetAmount,
      numAmount,
      formattedNumAmount,
      diff: formattedAssetAmount - formattedNumAmount,
      isValid: formattedAssetAmount >= formattedNumAmount
    });
    
    return formattedAssetAmount >= formattedNumAmount;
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
  
  // Parse amount with fixed precision to avoid floating point issues
  const numAmount = parseFloat(parseFloat(amount).toFixed(8));
  if (isNaN(numAmount) || numAmount <= 0) return "Please enter a valid amount";
  
  const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  
  if (tradeType === "buy") {
    // Use USDT from assets directly
    const usdtAsset = assets.find(a => a.symbol.toUpperCase() === "USDT");
    const usdtBalance = usdtAsset ? usdtAsset.amount : 0;
    
    // Calculate total cost with high precision
    const totalCost = parseFloat((numAmount * selectedPrice).toFixed(8));
    
    // Format both balances to same precision before comparison
    const formattedUsdtBalance = parseFloat(usdtBalance.toFixed(8));
    const formattedTotalCost = parseFloat(totalCost.toFixed(8));
    
    // Debug log for error checks
    console.log("Error check:", {
      usdtBalance,
      formattedUsdtBalance,
      totalCost,
      formattedTotalCost,
      diff: formattedUsdtBalance - formattedTotalCost,
      isValid: formattedUsdtBalance >= formattedTotalCost
    });
    
    if (formattedUsdtBalance < formattedTotalCost) {
      // Format the error message with minimal decimal places to avoid confusion
      return `Insufficient USDT balance. You need $${totalCost.toFixed(2)} but have $${usdtBalance.toFixed(2)}`;
    }
  } 
  else if (tradeType === "sell") {
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    
    // Format both values to same precision before comparison
    if (!userAsset) return `You don't have any ${selectedCrypto}`;
    
    const formattedAssetAmount = parseFloat(userAsset.amount.toFixed(8));
    const formattedNumAmount = parseFloat(numAmount.toFixed(8));
    
    if (formattedAssetAmount < formattedNumAmount) {
      // Use displayable format to avoid confusing users with too many decimals
      const available = userAsset.amount.toFixed(8);
      return `Insufficient ${selectedCrypto}. You have ${available} but want to sell ${numAmount}`;
    }
  }
  else if (tradeType === "swap") {
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    
    // Format both values to same precision before comparison
    if (!userAsset) return `You don't have any ${selectedCrypto}`;
    
    const formattedAssetAmount = parseFloat(userAsset.amount.toFixed(8));
    const formattedNumAmount = parseFloat(numAmount.toFixed(8));
    
    if (formattedAssetAmount < formattedNumAmount) {
      const available = userAsset.amount.toFixed(8);
      return `Insufficient ${selectedCrypto}. You have ${available} but want to swap ${numAmount}`;
    }
    if (!targetCrypto) {
      return "Please select a target cryptocurrency";
    }
  }
  
  return "";
};
