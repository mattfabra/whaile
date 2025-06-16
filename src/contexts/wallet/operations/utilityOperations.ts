
import { useState, useCallback } from "react";
import { Asset, Transaction } from "@/types/wallet";
import { cleanupAssets, isValidAsset } from "@/services/wallet/assetCleaner";
import { errorManager } from "@/services/error/errorManager";

// Cache para dados de preços
const priceCache = new Map<string, { price: number; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

export const useUtilityOperations = (initialAssets: Asset[], initialBalance: number) => {
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [balance, setBalance] = useState(initialBalance);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  /**
   * MELHORADO: Adiciona fundos com validação e limpeza
   */
  const addFunds = useCallback((amount: number) => {
    try {
      if (amount <= 0) {
        throw new Error("Amount must be positive");
      }

      console.log(`💰 Adding ${amount} funds to balance`);
      setBalance(prev => prev + amount);
      
      // Adicionar transação
      const transaction: Transaction = {
        id: Date.now().toString(),
        type: 'deposit',
        amount,
        asset: 'USD',
        timestamp: new Date(),
        status: 'completed'
      };
      
      setTransactions(prev => [transaction, ...prev]);
      
      errorManager.report('WALLET', 'LOW', `Added ${amount} funds successfully`);
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      errorManager.report('WALLET', 'HIGH', `Failed to add funds: ${errorMessage}`, { amount });
      throw error;
    }
  }, []);

  /**
   * NOVO: Atualiza assets com limpeza automática
   */
  const setAssetsWithCleanup = useCallback((newAssets: Asset[] | ((prev: Asset[]) => Asset[])) => {
    setAssets(prev => {
      const assetsToProcess = typeof newAssets === 'function' ? newAssets(prev) : newAssets;
      
      // Aplicar limpeza
      const { cleanedAssets, removedDustAssets } = cleanupAssets(assetsToProcess);
      
      if (removedDustAssets.length > 0) {
        console.log("🧹 Removed dust assets:", removedDustAssets.map(a => `${a.symbol}: ${a.amount}`));
        errorManager.report('WALLET', 'LOW', `Cleaned ${removedDustAssets.length} dust assets`);
      }
      
      // Validar assets limpos
      const validAssets = cleanedAssets.filter(isValidAsset);
      
      if (validAssets.length !== cleanedAssets.length) {
        const invalidCount = cleanedAssets.length - validAssets.length;
        errorManager.report('WALLET', 'MEDIUM', `Filtered ${invalidCount} invalid assets`);
      }
      
      return validAssets;
    });
  }, []);

  /**
   * NOVO: Limpa cache de preços antigos
   */
  const clearChartCache = useCallback(() => {
    try {
      priceCache.clear();
      console.log("🗑️ Price cache cleared");
      errorManager.report('SYSTEM', 'LOW', 'Price cache cleared successfully');
    } catch (error) {
      errorManager.report('SYSTEM', 'MEDIUM', 'Failed to clear price cache');
    }
  }, []);

  /**
   * NOVO: Obtem preço com cache
   */
  const getCachedPrice = useCallback((symbol: string): number | null => {
    const cached = priceCache.get(symbol);
    if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
      return cached.price;
    }
    return null;
  }, []);

  /**
   * NOVO: Atualiza cache de preços
   */
  const setCachedPrice = useCallback((symbol: string, price: number) => {
    priceCache.set(symbol, { price, timestamp: Date.now() });
  }, []);

  return {
    assets,
    setAssets: setAssetsWithCleanup,
    balance,
    setBalance,
    transactions,
    setTransactions,
    addFunds,
    clearChartCache,
    getCachedPrice,
    setCachedPrice
  };
};

export { clearChartCache } from './utilityOperations';
