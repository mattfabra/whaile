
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
 * Obtém resumo completo da carteira para o Alfred usar nas respostas
 */
export function getWalletSummary(wallet: WalletContextType): WalletSummary {
  const DUST_THRESHOLD = 0.00001;
  const validAssets = wallet.assets.filter(asset => asset.amount > DUST_THRESHOLD);
  
  // CORREÇÃO: Usar apenas wallet.balance como total (já inclui valor efetivo)
  const totalBalance = wallet.balance;
  
  // Identificar stablecoins principais
  const stablecoins = validAssets.filter(asset => 
    ['USDT', 'USDC', 'DAI', 'BUSD'].includes(asset.symbol.toUpperCase())
  );
  
  // Top 3 assets por valor
  const topAssets = validAssets
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  
  return {
    totalBalance,
    totalAssets: validAssets.length,
    assets: validAssets,
    hasBalance: totalBalance > 10, // Considera que tem saldo se > R$ 10
    primaryStablecoins: stablecoins,
    topAssets,
    stakingCount: wallet.stakingPositions.length,
    lendingCount: wallet.lendingPositions.length
  };
}

/**
 * Formata informações da carteira para uso nas respostas
 */
export function formatWalletForResponse(walletData: WalletSummary): string {
  if (!walletData.hasBalance) {
    return "sua carteira está vazia";
  }
  
  let description = `R$ ${walletData.totalBalance.toFixed(2)} no total`;
  
  if (walletData.primaryStablecoins.length > 0) {
    const stableAmount = walletData.primaryStablecoins.reduce((sum, asset) => sum + asset.value, 0);
    description += `, incluindo R$ ${stableAmount.toFixed(2)} em stablecoins`;
  }
  
  if (walletData.topAssets.length > 0) {
    const topAsset = walletData.topAssets[0];
    description += ` e ${topAsset.amount.toFixed(4)} ${topAsset.symbol}`;
  }
  
  return description;
}

/**
 * Verifica se o usuário tem saldo suficiente para uma operação
 */
export function checkSufficientBalance(
  walletData: WalletSummary,
  amount: number,
  sourceCrypto?: string
): { hasBalance: boolean; message?: string } {
  if (!sourceCrypto) {
    // Verificar saldo geral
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
  
  if (asset.value >= amount) {
    return { hasBalance: true };
  }
  
  return { 
    hasBalance: false, 
    message: `Você tem ${asset.amount.toFixed(4)} ${asset.symbol} (R$ ${asset.value.toFixed(2)}), mas precisa de R$ ${amount.toFixed(2)}` 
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
