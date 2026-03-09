/**
 * @deprecated Este hook está DEPRECADO. Use useOnchainAssets em vez disso.
 * 
 * MOTIVO DA DEPRECAÇÃO:
 * Este hook usa useWalletConnection que SÓ reconhece wallets externas via window.ethereum.
 * Para garantir sincronização entre todas as wallets (interna WhAiLe + externa),
 * use useOnchainAssets que usa useUnifiedWallet como fonte única de verdade.
 * 
 * MIGRAÇÃO:
 * - import { useOnchainBalance } from "@/hooks/useOnchainBalance";
 * + import { useOnchainAssets } from "@/hooks/useOnchainAssets";
 * 
 * - const { assets, isLoading, refresh } = useOnchainBalance();
 * + const { assets, isLoading, refresh } = useOnchainAssets();
 */

import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { TokenService } from '@/services/wallet/tokenService';
import { getKnownTokens, getTokenPrice, MOCK_TOKEN_PRICES } from '@/config/knownTokens';
import { Asset } from '@/types/wallet';
import { isNetworkSupported } from '@/config/networkMapping';

export interface OnchainBalance {
  assets: Asset[];
  totalValue: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

export const useOnchainBalance = (): OnchainBalance => {
  const { account, provider, chainId, isConnected } = useWalletConnection();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchBalances = useCallback(async () => {
    if (!account || !provider || !chainId || !isConnected) {
      setAssets([]);
      setError(null);
      return;
    }

    // Verificar se a rede é suportada
    if (!isNetworkSupported(chainId)) {
      setAssets([]);
      setError(`Rede não suportada (Chain ID: ${chainId})`);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const newAssets: Asset[] = [];

      // 1. Buscar saldo de ETH/BNB nativo - SEMPRE incluir mesmo se zero para visibilidade
      const ethBalance = await provider.getBalance(account);
      const ethAmount = parseFloat(ethers.formatEther(ethBalance));
      
      // Determinar símbolo nativo baseado na rede
      const nativeSymbol = chainId === 56 || chainId === 97 ? 'BNB' : 'ETH';
      const nativeName = chainId === 56 || chainId === 97 ? 'BNB' : 'Ethereum';
      
      // ETH/BNB SEMPRE aparece na lista (mesmo com saldo 0 para testnet)
      const nativePrice = getTokenPrice(nativeSymbol);
      newAssets.push({
        symbol: nativeSymbol,
        name: nativeName,
        amount: ethAmount,
        value: ethAmount * nativePrice
      });

      // 2. Buscar saldos de tokens conhecidos (WHAI, WETH, etc)
      const knownTokens = getKnownTokens(chainId);
      
      for (const token of knownTokens) {
        try {
          const balance = await TokenService.getTokenBalance(
            token.address,
            account
          );
          
          const amount = parseFloat(balance.balance);
          const price = getTokenPrice(token.symbol);
          
          // WHAI SEMPRE aparece (é o token nativo da WhAiLe)
          // Outros tokens aparecem se tiverem saldo > 0.00001
          if (token.symbol === 'WHAI' || amount > 0.00001) {
            newAssets.push({
              symbol: token.symbol,
              name: token.name,
              amount: amount,
              value: amount * price
            });
          }
        } catch (tokenError) {
          console.warn(`Failed to fetch balance for ${token.symbol}:`, tokenError);
          
          // Se falhou mas é WHAI, adicionar com saldo 0 para visibilidade
          if (token.symbol === 'WHAI') {
            newAssets.push({
              symbol: token.symbol,
              name: token.name,
              amount: 0,
              value: 0
            });
          }
        }
      }

      setAssets(newAssets);
      setLastUpdated(new Date());
      console.log('🔗 [ONCHAIN] Balances updated:', newAssets.map(a => `${a.symbol}: ${a.amount}`));
    } catch (err) {
      console.error('🔗 [ONCHAIN] Error fetching balances:', err);
      setError('Falha ao buscar saldos on-chain');
    } finally {
      setIsLoading(false);
    }
  }, [account, provider, chainId, isConnected]);

  // Buscar saldos quando conectar ou mudar de conta/rede
  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  // Auto-refresh a cada 30 segundos quando conectado
  useEffect(() => {
    if (!isConnected) return;

    const interval = setInterval(() => {
      fetchBalances();
    }, 30000);

    return () => clearInterval(interval);
  }, [isConnected, fetchBalances]);

  // Listener para eventos de transação
  useEffect(() => {
    const handleTransactionComplete = () => {
      console.log('🔗 [ONCHAIN] Transaction detected, refreshing balances...');
      setTimeout(fetchBalances, 2000); // Aguardar confirmação
    };

    window.addEventListener('transaction-complete', handleTransactionComplete);
    window.addEventListener('swap-completed', handleTransactionComplete);
    window.addEventListener('dex-swap-success', handleTransactionComplete);

    return () => {
      window.removeEventListener('transaction-complete', handleTransactionComplete);
      window.removeEventListener('swap-completed', handleTransactionComplete);
      window.removeEventListener('dex-swap-success', handleTransactionComplete);
    };
  }, [fetchBalances]);

  const totalValue = assets.reduce((sum, asset) => sum + asset.value, 0);

  return {
    assets,
    totalValue,
    isLoading,
    error,
    lastUpdated,
    refresh: fetchBalances
  };
};
