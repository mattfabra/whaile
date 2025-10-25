
// Re-export all crypto service features from a single entry point
export * from './types';
export * from './initialData';
export * from './priceHooks';
export * from './price/priceConfig';
export * from './price/priceStore';
export * from './marketNews';
export * from './recommendations';
export * from './coingeckoApi';
// Export stakingYieldService without calculateProjectedEarnings to avoid duplicate
import {
  calculateStakingRewards,
  formatStakingNumber,
  getDynamicApy,
  updateAllStakingRewards
} from './stakingYieldService';
export {
  calculateStakingRewards,
  formatStakingNumber,
  getDynamicApy,
  updateAllStakingRewards
};
// Re-export lending items
export * from './lending';
export { 
  getAssetRiskFactor, 
  calculateCollateralValue, 
  calculateMaxBorrowAmount,
  calculateCurrentLTV,
  calculateHealthFactor,
  isPositionAtRisk,
  ASSET_RISK_FACTORS
} from './ltvService';
export * from './riskMitigationService';
export * from '../insurance/p2pInsuranceService';

// Export specific portfolio service functions to avoid conflicts
export { 
  loadTransactions, 
  saveTransactions, 
  loadAssets, 
  saveAssets, 
  loadBalance, 
  saveBalance, 
  calculatePortfolioValue, 
  calculateAssetDistribution,
  saveStakingPositions,
  loadStakingPositions
} from './portfolioService';
export * from './favoritesService';

// Export DEX and price oracle services
export { unifiedPriceOracle } from '../dex/unifiedPriceOracle';
export { chainlinkPriceService } from '../web3/chainlinkPriceFeeds';
