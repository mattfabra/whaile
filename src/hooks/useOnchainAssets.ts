/**
 * HOOK FUNDAMENTAL: useOnchainAssets
 * 
 * Este hook é a ÚNICA FONTE DE VERDADE para saldos on-chain na WhAiLe DEX.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. ETH/BNB (moeda nativa) → usa provider.getBalance()
 * 2. Tokens ERC-20 (WHAI, WETH, USDT) → usa contract.balanceOf()
 * 3. Wallet ativa = única fonte de verdade
 * 4. Nenhum dado mockado ou cacheado como "verdade"
 * 
 * Este hook NÃO PODE ser modificado para usar dados locais/mock.
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { ethers } from "ethers";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { getKnownTokens, MOCK_TOKEN_PRICES, KnownToken } from "@/config/knownTokens";
import { getNetworkInfo, isNetworkSupported } from "@/config/networkMapping";
import { Asset } from "@/types/wallet";

export interface OnchainAsset extends Asset {
  isNative: boolean;
  address?: string;
  decimals: number;
}

export interface UseOnchainAssetsResult {
  assets: OnchainAsset[];
  nativeAsset: OnchainAsset | null;
  tokenAssets: OnchainAsset[];
  getAssetBalance: (symbol: string) => number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  isOnChain: boolean;
  refresh: () => Promise<void>;
}

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)"
];

export function useOnchainAssets(): UseOnchainAssetsResult {
  const { address, signer, walletType, chainId, isConnected } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();
  
  const [assets, setAssets] = useState<OnchainAsset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Determine active chain ID
  const activeChainId = chainId || currentNetwork?.chainId || 11155111;
  
  // Determine native symbol based on chain
  const networkInfo = useMemo(() => 
    getNetworkInfo(activeChainId), [activeChainId]
  );
  const nativeSymbol = networkInfo?.symbol || "ETH";
  const nativeName = networkInfo?.name || "Ethereum";

  const fetchBalances = useCallback(async () => {
    // 🔒 PROTECTION: Don't clear during transitions
    if (isTransitioning) {
      console.log("⏳ [ONCHAIN ASSETS] Transition in progress, skipping fetch");
      return;
    }

    if (!address || !signer?.provider) {
      console.log("🔗 [ONCHAIN ASSETS] No address or provider, waiting...");
      // 🔒 PROTECTION: Only clear if assets are empty (avoid overwrite)
      if (assets.length === 0) {
        setError(null);
      }
      return;
    }

    // Check if network is supported
    if (!isNetworkSupported(activeChainId)) {
      setError(`Rede não suportada (Chain ID: ${activeChainId})`);
      setAssets([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const provider = signer.provider;
      const newAssets: OnchainAsset[] = [];

      // ═══════════════════════════════════════════════════════════════════
      // 1. MOEDA NATIVA (ETH/BNB) - USA provider.getBalance()
      // ═══════════════════════════════════════════════════════════════════
      console.log(`🔗 [ONCHAIN ASSETS] Fetching native ${nativeSymbol} balance...`);
      const nativeBalance = await provider.getBalance(address);
      const nativeAmount = parseFloat(ethers.formatEther(nativeBalance));
      const nativePrice = MOCK_TOKEN_PRICES[nativeSymbol] || MOCK_TOKEN_PRICES['ETH'] || 0;
      
      // ETH/BNB SEMPRE aparece (mesmo com saldo 0)
      newAssets.push({
        symbol: nativeSymbol,
        name: nativeName,
        amount: nativeAmount,
        value: nativeAmount * nativePrice,
        isNative: true,
        decimals: 18
      });
      console.log(`✅ [ONCHAIN ASSETS] ${nativeSymbol}: ${nativeAmount} (via getBalance)`);

      // ═══════════════════════════════════════════════════════════════════
      // 2. TOKENS ERC-20 (WHAI, WETH, etc) - USA contract.balanceOf()
      // ═══════════════════════════════════════════════════════════════════
      const knownTokens = getKnownTokens(activeChainId);
      console.log(`🔗 [ONCHAIN ASSETS] Fetching ${knownTokens.length} ERC-20 tokens...`);
      
      for (const token of knownTokens) {
        try {
          const contract = new ethers.Contract(token.address, ERC20_ABI, provider);
          const rawBalance = await contract.balanceOf(address);
          const tokenAmount = parseFloat(ethers.formatUnits(rawBalance, token.decimals));
          const tokenPrice = MOCK_TOKEN_PRICES[token.symbol] || 0;
          
          // WHAI SEMPRE aparece (token nativo da WhAiLe DEX)
          // Outros tokens aparecem se tiverem saldo > dust threshold
          if (token.symbol === 'WHAI' || tokenAmount > 0.00001) {
            newAssets.push({
              symbol: token.symbol,
              name: token.name,
              amount: tokenAmount,
              value: tokenAmount * tokenPrice,
              isNative: false,
              address: token.address,
              decimals: token.decimals
            });
            console.log(`✅ [ONCHAIN ASSETS] ${token.symbol}: ${tokenAmount} (via balanceOf)`);
          }
        } catch (tokenError) {
          console.warn(`⚠️ [ONCHAIN ASSETS] Failed to fetch ${token.symbol}:`, tokenError);
          
          // WHAI aparece mesmo com erro (para visibilidade)
          if (token.symbol === 'WHAI') {
            newAssets.push({
              symbol: token.symbol,
              name: token.name,
              amount: 0,
              value: 0,
              isNative: false,
              address: token.address,
              decimals: token.decimals
            });
          }
        }
      }

      // 🔒 PROTECTION: Only update if we have valid data
      if (newAssets.length > 0) {
        setAssets(newAssets);
        setLastUpdated(new Date());
        console.log(`🔗 [ONCHAIN ASSETS] Total: ${newAssets.length} assets loaded`);
      } else {
        console.log("⚠️ [ONCHAIN ASSETS] No assets found, keeping previous state");
      }
    } catch (err: any) {
      console.error("❌ [ONCHAIN ASSETS] Error fetching balances:", err);
      setError(err.message || "Failed to fetch balances");
      // 🔒 PROTECTION: Don't clear assets on error - keep last valid state
    } finally {
      setIsLoading(false);
    }
  }, [address, signer, activeChainId, nativeSymbol, nativeName, walletType, isTransitioning, assets.length]);

  // Initial fetch and on changes
  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  // Auto-refresh every 30 seconds (but not during transitions)
  useEffect(() => {
    if (!isConnected || !address || isTransitioning) return;

    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [isConnected, address, fetchBalances, isTransitioning]);

  // 🔥 CRITICAL: Listen for wallet type changes and reset properly
  useEffect(() => {
    const handleWalletTypeChanged = (event: CustomEvent) => {
      console.log('🔄 [ONCHAIN ASSETS] Wallet type changed, resetting...', event.detail);
      setIsTransitioning(true);
      setAssets([]); // Clear for new wallet
      setError(null);
      
      // Small delay to let context update, then fetch
      setTimeout(() => {
        setIsTransitioning(false);
        fetchBalances();
      }, 500);
    };

    window.addEventListener('wallet-type-changed', handleWalletTypeChanged as EventListener);
    return () => {
      window.removeEventListener('wallet-type-changed', handleWalletTypeChanged as EventListener);
    };
  }, [fetchBalances]);

  // Refresh on transaction events
  useEffect(() => {
    const handleTransaction = () => {
      console.log('🔗 [ONCHAIN ASSETS] Transaction event detected, refreshing...');
      setTimeout(fetchBalances, 2000);
    };

    window.addEventListener('transaction-complete', handleTransaction);
    window.addEventListener('swap-completed', handleTransaction);
    window.addEventListener('dex-swap-success', handleTransaction);
    window.addEventListener('staking-position-created', handleTransaction);
    window.addEventListener('portfolio-updated', handleTransaction);

    return () => {
      window.removeEventListener('transaction-complete', handleTransaction);
      window.removeEventListener('swap-completed', handleTransaction);
      window.removeEventListener('dex-swap-success', handleTransaction);
      window.removeEventListener('staking-position-created', handleTransaction);
      window.removeEventListener('portfolio-updated', handleTransaction);
    };
  }, [fetchBalances]);

  // Derived values
  const nativeAsset = useMemo(() => 
    assets.find(a => a.isNative) || null, [assets]
  );
  
  const tokenAssets = useMemo(() => 
    assets.filter(a => !a.isNative), [assets]
  );

  // Helper function to get balance by symbol
  const getAssetBalance = useCallback((symbol: string): number => {
    const normalizedSymbol = symbol.toUpperCase();
    const asset = assets.find(a => a.symbol.toUpperCase() === normalizedSymbol);
    return asset?.amount || 0;
  }, [assets]);

  return {
    assets,
    nativeAsset,
    tokenAssets,
    getAssetBalance,
    isLoading,
    error,
    lastUpdated,
    isOnChain: !!address && !!signer,
    refresh: fetchBalances
  };
}
