
// Re-export all crypto service features from a single entry point
export * from './types';
export * from './initialData';
export * from './priceHooks';
export * from './marketNews';
export * from './recommendations';
export * from './coingeckoApi';
export * from './stakingYieldService';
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
  loadStakingPositions,
  saveLendingPositions,
  loadLendingPositions,
  saveBorrowingPositions,
  loadBorrowingPositions
} from './portfolioService';
export * from './favoritesService';
export * from './lendingService';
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
