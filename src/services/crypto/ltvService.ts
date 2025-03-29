
import { Asset, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { CryptoPrice } from "./types";

// Constantes para o sistema de empréstimo
export const MAX_LTV_RATIO = 0.75; // 75% LTV máximo
export const LIQUIDATION_THRESHOLD = 0.85; // 85% threshold para liquidação
export const HEALTH_FACTOR_SAFE = 1.1; // Fator de saúde considerado seguro

// Mapeia ativos para seus fatores de risco (quanto menor, mais seguro o ativo é considerado)
export const ASSET_RISK_FACTORS: Record<string, number> = {
  'BTC': 0.7, // 70% LTV máximo para Bitcoin
  'ETH': 0.75, // 75% LTV máximo para Ethereum
  'USDT': 0.9, // 90% LTV máximo para stablecoins
  'USDC': 0.9,
  'SOL': 0.65, // 65% LTV máximo para Solana
  'BNB': 0.7,
  'DOT': 0.6,
  'ADA': 0.6,
  'AVAX': 0.65,
  'MATIC': 0.65,
  'LINK': 0.6,
  'UNI': 0.55,
  'DOGE': 0.4, // Memecoins têm LTV mais baixo
  'SHIB': 0.3,
};

// Retorna o fator de risco para um ativo específico
export const getAssetRiskFactor = (asset: string): number => {
  return ASSET_RISK_FACTORS[asset] || 0.5; // Default de 50% para ativos desconhecidos
};

// Calcula o valor atual do colateral com base nos preços atuais
export const calculateCollateralValue = (
  collateralAsset: string,
  collateralAmount: number,
  prices: CryptoPrice[]
): number => {
  const assetPrice = prices.find(p => p.symbol === collateralAsset);
  if (!assetPrice) return collateralAmount; // Fallback se o preço não for encontrado
  
  return collateralAmount * assetPrice.price;
};

// Calcula o valor máximo que pode ser emprestado com base no colateral
export const calculateMaxBorrowAmount = (
  collateralAsset: string,
  collateralAmount: number,
  borrowAsset: string,
  prices: CryptoPrice[]
): number => {
  const collateralPrice = prices.find(p => p.symbol === collateralAsset);
  const borrowPrice = prices.find(p => p.symbol === borrowAsset);
  
  if (!collateralPrice || !borrowPrice) return 0;
  
  const collateralValue = collateralAmount * collateralPrice.price;
  const riskFactor = getAssetRiskFactor(collateralAsset);
  
  // Valor máximo que pode ser emprestado em USD
  const maxBorrowValueUSD = collateralValue * riskFactor;
  
  // Converter para quantidade do ativo que está sendo emprestado
  return maxBorrowValueUSD / borrowPrice.price;
};

// Calcula o Loan-to-Value atual
export const calculateCurrentLTV = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): number => {
  const borrowAssetPrice = prices.find(p => p.symbol === borrowingPosition.asset);
  const collateralAssetPrice = prices.find(p => p.symbol === borrowingPosition.collateral.asset);
  
  if (!borrowAssetPrice || !collateralAssetPrice) return 0;
  
  const borrowValue = (borrowingPosition.amount + borrowingPosition.interest) * borrowAssetPrice.price;
  const collateralValue = borrowingPosition.collateral.amount * collateralAssetPrice.price;
  
  return borrowValue / collateralValue;
};

// Calcula o fator de saúde do empréstimo (quanto maior, mais seguro)
export const calculateHealthFactor = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): number => {
  const ltv = calculateCurrentLTV(borrowingPosition, prices);
  const riskFactor = getAssetRiskFactor(borrowingPosition.collateral.asset);
  
  if (ltv === 0) return 999; // Valor infinitamente saudável se LTV for 0
  
  return (riskFactor * LIQUIDATION_THRESHOLD) / ltv;
};

// Verifica se uma posição de empréstimo está em risco de liquidação
export const isPositionAtRisk = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): boolean => {
  const healthFactor = calculateHealthFactor(borrowingPosition, prices);
  return healthFactor < HEALTH_FACTOR_SAFE;
};

// Simula taxas de juros dinâmicas com base na utilização do pool
export const getDynamicInterestRate = (
  asset: string,
  lendingPositions: LendingPosition[],
  borrowingPositions: BorrowingPosition[]
): { lendingApy: number; borrowingApr: number } => {
  // Calcular o total de ativos emprestados e tomados emprestados
  const totalLent = lendingPositions
    .filter(p => p.asset === asset)
    .reduce((sum, position) => sum + position.amount, 0);
  
  const totalBorrowed = borrowingPositions
    .filter(p => p.asset === asset)
    .reduce((sum, position) => sum + position.amount, 0);
  
  // Calcular a taxa de utilização (0-1)
  const utilizationRate = totalLent > 0 ? Math.min(totalBorrowed / totalLent, 1) : 0;
  
  // Modelo de taxa de juros:
  // - Taxa base: 1-5%
  // - Taxa variável: aumenta conforme a utilização do pool
  const baseRate = asset === 'USDT' || asset === 'USDC' ? 0.02 : 0.01; // 1-2% base
  
  // Para empréstimo (lending)
  // A taxa varia de 1-10% para não-stables e 2-15% para stables
  let lendingRate = baseRate + (utilizationRate * 0.09); // 1-10%
  if (asset === 'USDT' || asset === 'USDC') {
    lendingRate = baseRate + (utilizationRate * 0.13); // 2-15%
  }
  
  // Para tomada de empréstimo (borrowing)
  // A taxa é tipicamente mais alta que a de empréstimo
  const borrowingRate = lendingRate * 1.3; // 30% maior que a taxa de empréstimo
  
  return {
    lendingApy: lendingRate * 100, // Converter para percentual
    borrowingApr: borrowingRate * 100 // Converter para percentual
  };
};

// Simula potencial liquidação de colateral
export const simulateLiquidation = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): {
  shouldLiquidate: boolean;
  liquidationAmount: number;
  remainingCollateral: number;
} => {
  const healthFactor = calculateHealthFactor(borrowingPosition, prices);
  
  if (healthFactor >= HEALTH_FACTOR_SAFE) {
    return {
      shouldLiquidate: false,
      liquidationAmount: 0,
      remainingCollateral: borrowingPosition.collateral.amount
    };
  }
  
  // Calcular quanto colateral precisa ser liquidado para restaurar a saúde
  const borrowAssetPrice = prices.find(p => p.symbol === borrowingPosition.asset);
  const collateralAssetPrice = prices.find(p => p.symbol === borrowingPosition.collateral.asset);
  
  if (!borrowAssetPrice || !collateralAssetPrice) {
    return {
      shouldLiquidate: false,
      liquidationAmount: 0,
      remainingCollateral: borrowingPosition.collateral.amount
    };
  }
  
  const borrowValue = (borrowingPosition.amount + borrowingPosition.interest) * borrowAssetPrice.price;
  const collateralValue = borrowingPosition.collateral.amount * collateralAssetPrice.price;
  const riskFactor = getAssetRiskFactor(borrowingPosition.collateral.asset);
  
  // Calcular o valor de colateral necessário para um health factor seguro
  const requiredCollateralValue = borrowValue / (riskFactor * LIQUIDATION_THRESHOLD / HEALTH_FACTOR_SAFE);
  
  // Se precisamos de mais colateral do que temos, liquidar tudo
  if (requiredCollateralValue > collateralValue) {
    return {
      shouldLiquidate: true,
      liquidationAmount: borrowingPosition.collateral.amount,
      remainingCollateral: 0
    };
  }
  
  // Caso contrário, liquidar apenas o necessário
  const liquidationValue = collateralValue - requiredCollateralValue;
  const liquidationAmount = liquidationValue / collateralAssetPrice.price;
  
  return {
    shouldLiquidate: true,
    liquidationAmount: liquidationAmount,
    remainingCollateral: borrowingPosition.collateral.amount - liquidationAmount
  };
};

// Calculate overall loan-to-value ratio for all borrowing positions
export const getLoanToValue = (
  borrowingPositions: BorrowingPosition[],
  prices: CryptoPrice[]
): number => {
  if (borrowingPositions.length === 0 || prices.length === 0) return 0;
  
  // Sum up total borrowed value and total collateral value
  let totalBorrowedValue = 0;
  let totalCollateralValue = 0;
  
  borrowingPositions.forEach(position => {
    const borrowAssetPrice = prices.find(p => p.symbol === position.asset)?.price || 1;
    const collateralAssetPrice = prices.find(p => p.symbol === position.collateral.asset)?.price || 1;
    
    totalBorrowedValue += (position.amount + position.interest) * borrowAssetPrice;
    totalCollateralValue += position.collateral.amount * collateralAssetPrice;
  });
  
  // Calculate LTV as a percentage
  return totalCollateralValue > 0 ? (totalBorrowedValue / totalCollateralValue) * 100 : 0;
};
