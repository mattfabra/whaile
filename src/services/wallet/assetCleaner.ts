
import { Asset } from "@/types/wallet";

/**
 * NOVO: Sistema de limpeza e otimização de assets
 */

const DUST_THRESHOLD = 0.0001; // Threshold para considerar asset como "dust"
const ZERO_THRESHOLD = 0.000001; // Threshold para considerar como zero

export interface CleanupResult {
  cleanedAssets: Asset[];
  removedDustAssets: Asset[];
  consolidatedAssets: Asset[];
}

/**
 * Remove assets "dust" e consolida assets duplicados
 */
export function cleanupAssets(assets: Asset[]): CleanupResult {
  console.log("🧹 Starting asset cleanup for", assets.length, "assets");
  
  const removedDustAssets: Asset[] = [];
  const consolidatedAssets: Asset[] = [];
  const assetMap = new Map<string, Asset>();
  
  // 1. Consolidar assets duplicados e remover dust
  assets.forEach(asset => {
    // Verificar se é dust
    if (asset.amount < DUST_THRESHOLD && asset.amount > 0) {
      console.log("🗑️ Removing dust asset:", asset.symbol, asset.amount);
      removedDustAssets.push(asset);
      return;
    }
    
    // Verificar se é efetivamente zero
    if (asset.amount < ZERO_THRESHOLD) {
      console.log("🗑️ Removing zero asset:", asset.symbol, asset.amount);
      removedDustAssets.push(asset);
      return;
    }
    
    const symbol = asset.symbol.toUpperCase();
    const existing = assetMap.get(symbol);
    
    if (existing) {
      // Consolidar assets duplicados
      existing.amount += asset.amount;
      existing.value += asset.value;
      consolidatedAssets.push(asset);
      console.log("🔄 Consolidated", symbol, "- new amount:", existing.amount);
    } else {
      assetMap.set(symbol, { ...asset });
    }
  });
  
  const cleanedAssets = Array.from(assetMap.values()).filter(asset => asset.amount >= DUST_THRESHOLD);
  
  console.log("✅ Asset cleanup complete:", {
    original: assets.length,
    cleaned: cleanedAssets.length,
    removed: removedDustAssets.length,
    consolidated: consolidatedAssets.length
  });
  
  return {
    cleanedAssets,
    removedDustAssets,
    consolidatedAssets
  };
}

/**
 * Valida se um asset é válido para operações
 */
export function isValidAsset(asset: Asset): boolean {
  return asset.amount >= DUST_THRESHOLD && 
         asset.value > 0 && 
         Boolean(asset.symbol) && 
         Boolean(asset.name);
}

/**
 * Atualiza valor de um asset baseado em preço atual
 */
export function updateAssetValue(asset: Asset, currentPrice: number): Asset {
  return {
    ...asset,
    value: asset.amount * currentPrice
  };
}

/**
 * Verifica se dois assets são do mesmo tipo
 */
export function isSameAsset(asset1: Asset, asset2: Asset): boolean {
  return asset1.symbol.toUpperCase() === asset2.symbol.toUpperCase();
}

