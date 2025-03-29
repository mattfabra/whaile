
import { BorrowingPosition, LendingPosition } from "@/types/wallet";
import { CryptoPrice } from "./types";
import { ASSET_RISK_FACTORS, LIQUIDATION_THRESHOLD } from "./ltvService";

// Risk mitigation rules interface for better type safety
export interface RiskRule {
  id: string;
  title: string;
  description: string;
  icon: string;
}

// Define risk mitigation rules that will be displayed to users
export const RISK_MITIGATION_RULES: RiskRule[] = [
  {
    id: "ltv-limits",
    title: "Limites de LTV por Tipo de Ativo",
    description: "Diferentes ativos têm diferentes limites de LTV com base em sua volatilidade e liquidez.",
    icon: "percent",
  },
  {
    id: "auto-liquidation",
    title: "Liquidação Automática para Prevenir Déficits",
    description: "Se o LTV ultrapassar o limite máximo + 5%, o colateral começa a ser liquidado em partes para minimizar impacto no mercado.",
    icon: "shield-alert",
  },
  {
    id: "dynamic-ltv",
    title: "LTV Dinâmico com Base na Volatilidade",
    description: "Os limites de LTV são ajustados automaticamente conforme a volatilidade do mercado.",
    icon: "trending-down",
  },
  {
    id: "liquidation-penalty",
    title: "Penalidade para Liquidação",
    description: "Uma taxa de 5-10% sobre o valor liquidado é cobrada para compensar a plataforma e os liquidadores.",
    icon: "alert-circle",
  },
  {
    id: "variable-interest",
    title: "Taxas de Juros Variáveis Conforme o Risco",
    description: "Quanto maior o LTV, maior a taxa de juros sobre o empréstimo.",
    icon: "bar-chart",
  },
  {
    id: "cooldown-period",
    title: "Período de Cooldown em Flash Crashes",
    description: "Em quedas bruscas de preço (>20% em 1 min), liquidações são pausadas por 5-10 minutos.",
    icon: "clock",
  },
  {
    id: "alerts-history",
    title: "Histórico e Alertas para Usuários",
    description: "Alertas automáticos quando o LTV se aproxima do limite e histórico completo de transações.",
    icon: "bell",
  },
  {
    id: "reserve-fund",
    title: "Fundo de Reserva para Déficits",
    description: "Parte das taxas é separada para um Fundo de Segurança que cobre déficits em liquidações mal-sucedidas.",
    icon: "piggy-bank",
  },
  {
    id: "market-manipulation",
    title: "Proteção Contra Manipulação de Mercado",
    description: "Limites para empréstimos com ativos ilíquidos e tempo mínimo de bloqueio para colateral.",
    icon: "shield",
  },
];

// Get LTV risk level for display
export const getLTVRiskLevel = (ltv: number): 'safe' | 'medium' | 'high' => {
  if (ltv < 50) return 'safe';
  if (ltv < 70) return 'medium';
  return 'high';
};

// Get interest rate based on LTV (rule #5)
export const getInterestRateBasedOnLTV = (ltv: number, baseRate: number): number => {
  if (ltv < 50) return baseRate;
  if (ltv < 70) return baseRate * 1.5; // 50% increase
  return baseRate * 2; // 100% increase
};

// Check if liquidation is needed and calculate liquidation amount (rule #2)
export const calculateLiquidationNeeded = (
  borrowingPosition: BorrowingPosition,
  prices: CryptoPrice[]
): {
  shouldLiquidate: boolean;
  liquidationAmount: number;
  liquidationPenalty: number;
} => {
  // Get current prices
  const borrowAssetPrice = prices.find(p => p.symbol === borrowingPosition.asset)?.price || 0;
  const collateralAssetPrice = prices.find(p => p.symbol === borrowingPosition.collateral.asset)?.price || 0;
  
  if (borrowAssetPrice === 0 || collateralAssetPrice === 0) {
    return {
      shouldLiquidate: false,
      liquidationAmount: 0,
      liquidationPenalty: 0
    };
  }
  
  // Calculate current LTV
  const borrowValue = (borrowingPosition.amount + borrowingPosition.interest) * borrowAssetPrice;
  const collateralValue = borrowingPosition.collateral.amount * collateralAssetPrice;
  const currentLtv = (borrowValue / collateralValue) * 100;
  
  // Get max LTV for this asset type
  const assetRiskFactor = ASSET_RISK_FACTORS[borrowingPosition.collateral.asset] || 0.5;
  const maxLtv = assetRiskFactor * 100;
  
  // Check if liquidation is needed (max LTV + 5%)
  const liquidationThreshold = maxLtv + 5;
  
  if (currentLtv <= liquidationThreshold) {
    return {
      shouldLiquidate: false,
      liquidationAmount: 0,
      liquidationPenalty: 0
    };
  }
  
  // Calculate how much collateral needs to be liquidated
  // We want to bring the LTV back to a safe level (max LTV - 5%)
  const targetLtv = maxLtv - 5;
  const targetCollateralValue = borrowValue / (targetLtv / 100);
  const collateralToLiquidate = (collateralValue - targetCollateralValue) / collateralAssetPrice;
  
  // Calculate liquidation penalty (rule #4) - 7.5% (middle of 5-10% range)
  const liquidationPenalty = (collateralToLiquidate * collateralAssetPrice) * 0.075;
  
  return {
    shouldLiquidate: true,
    liquidationAmount: Math.min(collateralToLiquidate, borrowingPosition.collateral.amount),
    liquidationPenalty
  };
};

// Check if we're in a flash crash scenario to activate cooldown period (rule #6)
export const isInFlashCrash = (
  prices: CryptoPrice[],
  previousPrices: CryptoPrice[],
  threshold: number = 20 // Default 20% drop
): boolean => {
  for (const currentPrice of prices) {
    const previousPrice = previousPrices.find(p => p.symbol === currentPrice.symbol);
    if (!previousPrice) continue;
    
    const percentChange = ((currentPrice.price - previousPrice.price) / previousPrice.price) * 100;
    
    // If any asset dropped more than the threshold, we're in a flash crash
    if (percentChange < -threshold) {
      return true;
    }
  }
  
  return false;
};

// Calculate dynamic LTV adjustments based on market volatility (rule #3)
export const getDynamicLTVAdjustment = (
  asset: string,
  prices: CryptoPrice[],
  historicalPrices: CryptoPrice[][]
): number => {
  // Simple volatility calculation using standard deviation of recent price changes
  if (historicalPrices.length < 2) return 0;
  
  const assetPrices = historicalPrices.map(priceSet => {
    const price = priceSet.find(p => p.symbol === asset);
    return price ? price.price : 0;
  }).filter(price => price > 0);
  
  if (assetPrices.length < 2) return 0;
  
  // Calculate percentage changes
  const percentageChanges = [];
  for (let i = 1; i < assetPrices.length; i++) {
    const change = ((assetPrices[i] - assetPrices[i-1]) / assetPrices[i-1]) * 100;
    percentageChanges.push(change);
  }
  
  // Calculate standard deviation (simple volatility measure)
  const mean = percentageChanges.reduce((sum, val) => sum + val, 0) / percentageChanges.length;
  const squaredDiffs = percentageChanges.map(val => Math.pow(val - mean, 2));
  const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / squaredDiffs.length;
  const volatility = Math.sqrt(variance);
  
  // Adjust LTV based on volatility
  // Higher volatility = Lower LTV
  const baseAdjustment = 0;
  
  if (volatility > 10) return -15; // Very high volatility, reduce LTV by 15%
  if (volatility > 5) return -10;  // High volatility, reduce LTV by 10%
  if (volatility > 2) return -5;   // Moderate volatility, reduce LTV by 5%
  
  return baseAdjustment;
};
