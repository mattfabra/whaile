/**
 * Hook: useJupiterSwap
 * 
 * Integrates Jupiter V6 API into the swap flow.
 * Provides quote fetching and swap execution via Solana.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { jupiterService, QuoteResult, JupiterQuoteResponse } from '@/services/solana/jupiterService';
import { VersionedTransaction } from '@solana/web3.js';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';
import { supabase } from '@/integrations/supabase/client';
import debounce from 'lodash/debounce';

interface UseJupiterSwapReturn {
  quote: QuoteResult | null;
  isLoadingQuote: boolean;
  isExecuting: boolean;
  quoteError: string | null;
  fetchQuote: (inputSymbol: string, outputSymbol: string, amount: number) => void;
  executeSwap: () => Promise<{ success: boolean; error?: string }>;
  clearQuote: () => void;
  isJupiterAvailable: boolean;
}

export const useJupiterSwap = (): UseJupiterSwapReturn => {
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [isJupiterAvailable, setIsJupiterAvailable] = useState(false);
  const latestRequestRef = useRef(0);

  const { address, user } = usePrivyWallet();

  // Load Jupiter token list on mount
  useEffect(() => {
    jupiterService.loadTokenList().then((tokens) => {
      setIsJupiterAvailable(tokens.length > 0);
    });
  }, []);

  // Debounced quote fetching
  const debouncedFetch = useCallback(
    debounce(async (inputSymbol: string, outputSymbol: string, amount: number, requestId: number) => {
      try {
        setIsLoadingQuote(true);
        setQuoteError(null);

        const result = await jupiterService.getQuote(inputSymbol, outputSymbol, amount);

        // Only update if this is still the latest request
        if (latestRequestRef.current !== requestId) return;

        if (result) {
          setQuote(result);
        } else {
          setQuoteError('Não foi possível obter a cotação para este par');
        }
      } catch (error) {
        if (latestRequestRef.current === requestId) {
          setQuoteError('Erro ao buscar cotação');
        }
      } finally {
        if (latestRequestRef.current === requestId) {
          setIsLoadingQuote(false);
        }
      }
    }, 500),
    []
  );

  const fetchQuote = useCallback(
    (inputSymbol: string, outputSymbol: string, amount: number) => {
      if (!inputSymbol || !outputSymbol || amount <= 0) {
        setQuote(null);
        setQuoteError(null);
        return;
      }

      const requestId = Date.now();
      latestRequestRef.current = requestId;
      setIsLoadingQuote(true);
      debouncedFetch(inputSymbol, outputSymbol, amount, requestId);
    },
    [debouncedFetch]
  );

  const clearQuote = useCallback(() => {
    setQuote(null);
    setQuoteError(null);
  }, []);

  /**
   * Execute swap using the current quote.
   * Signs via Privy's Solana wallet.
   */
  const executeSwap = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (!quote?.rawQuote) {
      return { success: false, error: 'Nenhuma cotação disponível' };
    }

    // Get Solana wallet from Privy
    const solanaAddress = user?.wallet?.address;
    if (!solanaAddress) {
      return { success: false, error: 'Conecte sua carteira para realizar a troca' };
    }

    setIsExecuting(true);

    try {
      // Sign transaction using Privy's embedded wallet
      const signTransaction = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
        // Use Privy's signTransaction method
        // The wallet provider from Privy handles Solana transaction signing
        const provider = await (window as any).solana;
        if (provider?.signTransaction) {
          return await provider.signTransaction(tx);
        }
        throw new Error('Carteira Solana não disponível');
      };

      const result = await jupiterService.executeSwap(
        quote.rawQuote,
        solanaAddress,
        signTransaction
      );

      if (result.success) {
        // Save transaction to Supabase
        try {
          const { data: { user: supaUser } } = await supabase.auth.getUser();
          if (supaUser) {
            await supabase.from('transactions').insert({
              user_id: supaUser.id,
              transaction_type: 'swap',
              from_asset: quote.inputSymbol,
              to_asset: quote.outputSymbol,
              from_amount: quote.inputAmount,
              to_amount: quote.outputAmount,
              tx_hash: result.txSignature || null,
              status: 'confirmed',
              metadata: {
                source: 'jupiter_v6',
                priceImpact: quote.priceImpact,
                fee: quote.fee,
                route: quote.route,
              },
            });
          }
        } catch (dbError) {
          console.warn('[Jupiter] Failed to save transaction to DB:', dbError);
        }

        // Dispatch portfolio update event
        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: {
            timestamp: Date.now(),
            source: 'jupiter-swap-complete',
            fromCrypto: quote.inputSymbol,
            toCrypto: quote.outputSymbol,
            fromAmount: quote.inputAmount,
            toAmount: quote.outputAmount,
          }
        }));

        setQuote(null);
        return { success: true };
      }

      return { success: false, error: result.error };
    } catch (error: any) {
      console.error('[Jupiter] Execute swap error:', error);
      return { success: false, error: 'Algo deu errado, tente novamente' };
    } finally {
      setIsExecuting(false);
    }
  }, [quote, user]);

  return {
    quote,
    isLoadingQuote,
    isExecuting,
    quoteError,
    fetchQuote,
    executeSwap,
    clearQuote,
    isJupiterAvailable,
  };
};
