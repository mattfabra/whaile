import { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { getKnownTokens, MOCK_TOKEN_PRICES, KnownToken } from "@/config/knownTokens";
import { getNetworkInfo, isNetworkSupported } from "@/config/networkMapping";

export interface TokenBalance {
  symbol: string;
  name: string;
  balance: string;
  balanceFormatted: string;
  decimals: number;
  address: string;
  value: number;
}

export interface UnifiedBalanceResult {
  nativeBalance: string;
  nativeSymbol: string;
  nativeValue: number;
  tokens: TokenBalance[];
  totalValue: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  isOnChain: boolean;
  walletType: 'whaile' | 'external' | null;
  refresh: () => Promise<void>;
}

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)"
];

export function useUnifiedBalance(): UnifiedBalanceResult {
  const { address, signer, walletType, chainId } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();
  
  const [nativeBalance, setNativeBalance] = useState("0");
  const [tokens, setTokens] = useState<TokenBalance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Determine native symbol based on chain
  const networkInfo = chainId ? getNetworkInfo(chainId) : null;
  const nativeSymbol = networkInfo?.symbol || currentNetwork?.nativeCurrency?.symbol || "ETH";
  
  // Calculate native value
  const nativeValue = parseFloat(nativeBalance) * (MOCK_TOKEN_PRICES[nativeSymbol] || MOCK_TOKEN_PRICES['ETH'] || 0);

  // Calculate total value
  const totalValue = nativeValue + tokens.reduce((sum, t) => sum + t.value, 0);

  const fetchBalances = useCallback(async () => {
    if (!address || !signer?.provider) {
      setNativeBalance("0");
      setTokens([]);
      return;
    }

    // Check if network is supported
    const activeChainId = chainId || currentNetwork?.chainId;
    if (activeChainId && !isNetworkSupported(activeChainId)) {
      setError(`Rede não suportada (Chain ID: ${activeChainId})`);
      setNativeBalance("0");
      setTokens([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const provider = signer.provider;

      // 1. Fetch native balance (ETH/BNB) - SEMPRE incluir
      const balance = await provider.getBalance(address);
      const formattedBalance = ethers.formatEther(balance);
      setNativeBalance(formattedBalance);
      console.log(`🔗 [UNIFIED BALANCE] ${nativeSymbol}: ${formattedBalance}`);

      // 2. Fetch token balances for known tokens
      const knownTokens = getKnownTokens(activeChainId || 11155111);
      const tokenBalances: TokenBalance[] = [];

      for (const token of knownTokens) {
        try {
          const contract = new ethers.Contract(token.address, ERC20_ABI, provider);
          const rawBalance = await contract.balanceOf(address);
          const formattedBal = ethers.formatUnits(rawBalance, token.decimals);
          const balNum = parseFloat(formattedBal);
          const price = MOCK_TOKEN_PRICES[token.symbol] || 0;
          
          // WHAI SEMPRE aparece (é o token nativo da WhAiLe DEX)
          // Outros tokens aparecem se tiverem saldo > dust threshold
          if (token.symbol === 'WHAI' || balNum > 0.00001) {
            tokenBalances.push({
              symbol: token.symbol,
              name: token.name,
              balance: rawBalance.toString(),
              balanceFormatted: balNum.toFixed(4),
              decimals: token.decimals,
              address: token.address,
              value: balNum * price
            });
            console.log(`🔗 [UNIFIED BALANCE] ${token.symbol}: ${formattedBal}`);
          }
        } catch (err) {
          console.warn(`Failed to fetch balance for ${token.symbol}:`, err);
          
          // WHAI aparece mesmo com erro de fetch (para visibilidade)
          if (token.symbol === 'WHAI') {
            tokenBalances.push({
              symbol: token.symbol,
              name: token.name,
              balance: "0",
              balanceFormatted: "0.0000",
              decimals: token.decimals,
              address: token.address,
              value: 0
            });
          }
        }
      }

      setTokens(tokenBalances);
      setLastUpdated(new Date());
    } catch (err: any) {
      console.error("Error fetching balances:", err);
      setError(err.message || "Failed to fetch balances");
    } finally {
      setIsLoading(false);
    }
  }, [address, signer, chainId, currentNetwork?.chainId, nativeSymbol]);

  // Initial fetch and auto-refresh
  useEffect(() => {
    fetchBalances();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [fetchBalances]);

  // 🔥 CRITICAL: Listen for wallet type changes
  useEffect(() => {
    const handleWalletTypeChanged = (event: CustomEvent) => {
      console.log('🔄 [UNIFIED BALANCE] Wallet type changed, resetting...', event.detail);
      setNativeBalance("0");
      setTokens([]);
      
      // Small delay to let context update, then fetch
      setTimeout(fetchBalances, 500);
    };

    window.addEventListener('wallet-type-changed', handleWalletTypeChanged as EventListener);
    return () => {
      window.removeEventListener('wallet-type-changed', handleWalletTypeChanged as EventListener);
    };
  }, [fetchBalances]);

  // Refresh on transaction events
  useEffect(() => {
    const handleTransaction = () => {
      console.log('🔗 [UNIFIED BALANCE] Transaction event detected, refreshing...');
      setTimeout(fetchBalances, 2000);
    };

    window.addEventListener('transaction-complete', handleTransaction);
    window.addEventListener('swap-completed', handleTransaction);
    window.addEventListener('dex-swap-success', handleTransaction);

    return () => {
      window.removeEventListener('transaction-complete', handleTransaction);
      window.removeEventListener('swap-completed', handleTransaction);
      window.removeEventListener('dex-swap-success', handleTransaction);
    };
  }, [fetchBalances]);

  return {
    nativeBalance,
    nativeSymbol,
    nativeValue,
    tokens,
    totalValue,
    isLoading,
    error,
    lastUpdated,
    isOnChain: !!address && !!signer,
    walletType,
    refresh: fetchBalances
  };
}
