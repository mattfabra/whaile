import { WalletContextType, Asset } from "@/types/wallet";

export interface WalletSummary {
  totalBalance: number;
  totalAssets: number;
  assets: Asset[];
  hasBalance: boolean;
  primaryStablecoins: Asset[];
  topAssets: Asset[];
  stakingCount: number;
  lendingCount: number;
}

/**
 * CORRIGIDO: Obtém resumo completo da carteira usando o balance efetivo
 */
export function getWalletSummary(wallet: WalletContextType): WalletSummary {
  const DUST_THRESHOLD = 0.00001;
  const validAssets = wallet.assets.filter(asset => asset.amount > DUST_THRESHOLD);
  
  // CORREÇÃO CRÍTICA: Usar wallet.balance que já é calculado corretamente pelo WalletContext
  // Este valor já inclui todos os assets e é o valor efetivo da carteira
  const totalBalance = wallet.balance;
  
  console.log("📊 getWalletSummary - Debug:", {
    walletBalance: wallet.balance,
    validAssetsCount: validAssets.length,
    totalCalculated: totalBalance
  });
  
  // Identificar stablecoins principais
  const stablecoins = validAssets.filter(asset => 
    ['USDT', 'USDC', 'DAI', 'BUSD'].includes(asset.symbol.toUpperCase())
  );
  
  // Top 3 assets por quantidade (já que value pode estar desatualizado)
  const topAssets = validAssets
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3);
  
  const summary = {
    totalBalance,
    totalAssets: validAssets.length,
    assets: validAssets,
    hasBalance: totalBalance > 10, // Considera que tem saldo se > R$ 10
    primaryStablecoins: stablecoins,
    topAssets,
    stakingCount: wallet.stakingPositions.length,
    lendingCount: wallet.lendingPositions.length
  };
  
  console.log("✅ Wallet summary final:", {
    totalBalance: summary.totalBalance,
    hasBalance: summary.hasBalance,
    assetsCount: summary.totalAssets
  });
  
  return summary;
}

/**
 * MELHORADO: Formata informações da carteira considerando o valor efetivo
 */
export function formatWalletForResponse(walletData: WalletSummary): string {
  if (!walletData.hasBalance) {
    return "sua carteira está vazia";
  }
  
  // CORREÇÃO PRINCIPAL: Para carteiras com apenas 1 asset, mostrar formato simples
  if (walletData.totalAssets === 1) {
    const singleAsset = walletData.assets[0];
    const amount = singleAsset.amount;
    const symbol = singleAsset.symbol;
    
    // Formatação mais limpa para números
    const formattedAmount = amount >= 1 
      ? amount.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
      : amount.toFixed(6);
    
    return `${formattedAmount} ${symbol}`;
  }
  
  // Para carteiras com múltiplos assets, usar formato detalhado
  let description = `R$ ${walletData.totalBalance.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} no total`;
  
  if (walletData.primaryStablecoins.length > 0) {
    const stableAmount = walletData.primaryStablecoins.reduce((sum, asset) => sum + asset.amount, 0);
    description += `, incluindo ${stableAmount.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} em stablecoins`;
  }
  
  if (walletData.topAssets.length > 1) {
    const topAsset = walletData.topAssets[0];
    const formattedAmount = topAsset.amount >= 1 
      ? topAsset.amount.toLocaleString('pt-BR', { maximumFractionDigits: 3 })
      : topAsset.amount.toFixed(6);
    description += ` e ${formattedAmount} ${topAsset.symbol}`;
  }
  
  return description;
}

/**
 * CORRIGIDO: Verifica saldo usando o valor efetivo da carteira
 */
export function checkSufficientBalance(
  walletData: WalletSummary,
  amount: number,
  sourceCrypto?: string
): { hasBalance: boolean; message?: string } {
  if (!sourceCrypto) {
    // Verificar saldo geral usando o balance efetivo
    if (walletData.totalBalance >= amount) {
      return { hasBalance: true };
    }
    return { 
      hasBalance: false, 
      message: `Você tem R$ ${walletData.totalBalance.toFixed(2)}, mas precisa de R$ ${amount.toFixed(2)}` 
    };
  }
  
  // Verificar crypto específica
  const asset = walletData.assets.find(a => a.symbol.toUpperCase() === sourceCrypto.toUpperCase());
  if (!asset) {
    return { 
      hasBalance: false, 
      message: `Você não tem ${sourceCrypto} na sua carteira` 
    };
  }
  
  // Para crypto específica, verificar quantidade disponível
  if (asset.amount >= amount) {
    return { hasBalance: true };
  }
  
  return { 
    hasBalance: false, 
    message: `Você tem ${asset.amount.toFixed(6)} ${asset.symbol}, mas precisa de ${amount.toFixed(6)} ${sourceCrypto}` 
  };
}

/**
 * Calcula quantidade de crypto que pode comprar com determinado valor
 */
export function calculateBuyAmount(
  valueToSpend: number,
  cryptoSymbol: string,
  cryptoPrice?: number
): { amount: number; price: number } {
  // Preços hardcoded para simulação (em produção, viria da API)
  const cryptoPrices: Record<string, number> = {
    'BTC': 81000,
    'ETH': 3200,
    'SOL': 180,
    'ADA': 0.45,
    'DOT': 8.5,
    'AVAX': 42,
    'MATIC': 0.52,
    'LINK': 15,
    'XRP': 0.62
  };
  
  const price = cryptoPrice || cryptoPrices[cryptoSymbol.toUpperCase()] || 1;
  const amount = valueToSpend / price;
  
  return { amount, price };
}
