
// Re-export all crypto service features from a single entry point
export * from './types';
export * from './initialData';
export * from './hooks/useCryptoPrices';
export * from './hooks/useSingleCryptoPrice';
export * from './marketNews';
export * from './recommendations';
export * from './coingeckoApi';
export { 
  loadTransactions, 
  saveTransactions, 
  loadAssets, 
  saveAssets, 
  loadBalance, 
  saveBalance, 
  calculatePortfolioValue, 
  calculateAssetDistribution,
  saveLendingPositions,
  saveBorrowingPositions
} from './portfolioService';
export * from './favoritesService';
export * from './lendingService';
export * from './ltvService';
export * from './riskMitigationService';
export * from '../insurance/p2pInsuranceService';
