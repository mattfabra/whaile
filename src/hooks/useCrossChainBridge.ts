import { useState, useEffect, useCallback } from 'react';
import { crossChainBridgeService, BridgeQuote, BridgeTransaction } from '@/services/multichain/crossChainBridgeService';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { useToast } from '@/hooks/use-toast';

export function useCrossChainBridge() {
  const { signer, isConnected } = useUnifiedWallet();
  const { chainId } = useNetwork();
  const { toast } = useToast();
  
  const [quote, setQuote] = useState<BridgeQuote | null>(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [isBridging, setIsBridging] = useState(false);
  const [transactions, setTransactions] = useState<BridgeTransaction[]>([]);
  const [error, setError] = useState<string | null>(null);

  /**
   * Load bridge transactions
   */
  useEffect(() => {
    const loadTransactions = () => {
      const txs = crossChainBridgeService.getAllTransactions();
      setTransactions(txs);
    };

    loadTransactions();
    const interval = setInterval(loadTransactions, 5000); // Update every 5s

    return () => clearInterval(interval);
  }, []);

  /**
   * Get bridge quote
   */
  const getQuote = useCallback(async (
    fromChain: number,
    toChain: number,
    token: string,
    amount: string,
    slippage: number = 0.5
  ) => {
    setIsLoadingQuote(true);
    setError(null);

    try {
      const newQuote = await crossChainBridgeService.getQuote(
        fromChain,
        toChain,
        token,
        amount,
        slippage
      );

      if (!newQuote) {
        throw new Error('No bridge route available for this pair');
      }

      setQuote(newQuote);
      
      toast({
        title: 'Quote Ready',
        description: `Bridge ${amount} ${token} from chain ${fromChain} to ${toChain}`,
      });

      return newQuote;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to get quote';
      setError(message);
      
      toast({
        title: 'Quote Failed',
        description: message,
        variant: 'destructive'
      });
      
      return null;
    } finally {
      setIsLoadingQuote(false);
    }
  }, [toast]);

  /**
   * Execute bridge
   */
  const executeBridge = useCallback(async () => {
    if (!quote) {
      setError('No quote available');
      return null;
    }

    if (!signer) {
      setError('Wallet not connected');
      toast({
        title: 'Connection Required',
        description: 'Please connect your wallet to bridge tokens',
        variant: 'destructive'
      });
      return null;
    }

    setIsBridging(true);
    setError(null);

    try {
      toast({
        title: 'Bridge Started',
        description: 'Initiating cross-chain bridge transaction...',
      });

      const transaction = await crossChainBridgeService.executeBridge(quote, signer);
      
      setTransactions(prev => [transaction, ...prev]);
      setQuote(null);

      toast({
        title: 'Bridge Successful',
        description: `Bridging ${transaction.amount} ${transaction.token}. Est. time: ${quote.route.estimatedTime}s`,
      });

      return transaction;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Bridge failed';
      setError(message);
      
      toast({
        title: 'Bridge Failed',
        description: message,
        variant: 'destructive'
      });
      
      return null;
    } finally {
      setIsBridging(false);
    }
  }, [quote, signer, toast]);

  /**
   * Get transaction status
   */
  const getTransactionStatus = useCallback(async (txId: string) => {
    return await crossChainBridgeService.getTransactionStatus(txId);
  }, []);

  /**
   * Estimate gas for bridge
   */
  const estimateGas = useCallback(async (
    fromChain: number,
    toChain: number,
    amount: string
  ) => {
    try {
      const gas = await crossChainBridgeService.estimateGas(fromChain, toChain, amount);
      return gas;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to estimate gas';
      setError(message);
      return null;
    }
  }, []);

  /**
   * Clear quote
   */
  const clearQuote = useCallback(() => {
    setQuote(null);
    setError(null);
  }, []);

  return {
    // State
    quote,
    isLoadingQuote,
    isBridging,
    transactions,
    error,
    isConnected,
    currentChainId: chainId,
    
    // Functions
    getQuote,
    executeBridge,
    getTransactionStatus,
    estimateGas,
    clearQuote
  };
}
