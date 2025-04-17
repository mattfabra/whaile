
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

// Função aprimorada para validação de transações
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
    // Encontre o asset USDT diretamente
    const usdtAsset = assets.find(a => a.symbol.toUpperCase() === "USDT");
    if (!usdtAsset) return false;
    
    // Calcule o custo total considerando até 8 casas decimais para evitar erros de arredondamento
    const totalCost = parseFloat((numAmount * selectedPrice).toFixed(8));
    
    // Verifique se o usuário tem saldo USDT suficiente (com uma pequena margem para evitar problemas com números flutuantes)
    return usdtAsset.amount >= totalCost - 0.000001;
  } 
  else if (tradeType === "sell") {
    // Verifique se o usuário tem o crypto suficiente para vender
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    // Aplique uma pequena margem para evitar problemas com números flutuantes
    return userAsset ? userAsset.amount >= numAmount - 0.000001 : false;
  }
  else if (tradeType === "swap" && targetCrypto) {
    // Verifique se o usuário tem o crypto de origem suficiente
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    // Aplique uma pequena margem para evitar problemas com números flutuantes
    return userAsset ? userAsset.amount >= numAmount - 0.000001 : false;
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
    // Verificar o saldo USDT diretamente
    const usdtAsset = assets.find(a => a.symbol.toUpperCase() === "USDT");
    const usdtBalance = usdtAsset ? usdtAsset.amount : 0;
    const totalCost = parseFloat((numAmount * selectedPrice).toFixed(8));
    
    if (usdtBalance < totalCost) {
      return `Insufficient USDT balance. You need $${totalCost.toFixed(2)} but have $${usdtBalance.toFixed(2)}`;
    }
  } 
  else if (tradeType === "sell") {
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    if (!userAsset || userAsset.amount < numAmount) {
      const available = userAsset ? userAsset.amount.toFixed(8) : 0;
      return `Insufficient ${selectedCrypto}. You have ${available} but want to sell ${numAmount}`;
    }
  }
  else if (tradeType === "swap") {
    const userAsset = assets.find(a => a.symbol === selectedCrypto);
    if (!userAsset || userAsset.amount < numAmount) {
      const available = userAsset ? userAsset.amount.toFixed(8) : 0;
      return `Insufficient ${selectedCrypto}. You have ${available} but want to swap ${numAmount}`;
    }
    if (!targetCrypto) {
      return "Please select a target cryptocurrency";
    }
  }
  
  return "";
};
