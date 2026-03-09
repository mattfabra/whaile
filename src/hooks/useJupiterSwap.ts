/**
 * Hook: useJupiterSwap
 * 
 * Integração exclusiva com Jupiter V6 API para swaps na Solana.
 * - Busca cotações em tempo real
 * - Auto-refresh a cada 30 segundos
 * - Execução via Privy wallet
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { jupiterService, QuoteResult, JupiterQuoteResponse } from '@/services/solana/jupiterService';
import { VersionedTransaction } from '@solana/web3.js';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';
import { supabase } from '@/integrations/supabase/client';
import debounce from 'lodash/debounce';

const QUOTE_REFRESH_INTERVAL = 30_000; // 30 seconds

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
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastParamsRef = useRef<{ input: string; output: string; amount: number } | null>(null);

  const { address: privyAddress, user } = usePrivyWallet();

  // Get Solana address from linkedAccounts
  const solanaAddress = useMemo(() => {
    if (!user?.linkedAccounts) return privyAddress;
    const solanaAccount = (user.linkedAccounts as any[]).find(
      (account) => account.type === 'solana_wallet'
    );
    return solanaAccount?.address ?? privyAddress;
  }, [user, privyAddress]);

  // Load Jupiter token list on mount
  useEffect(() => {
    jupiterService.loadTokenList().then((tokens) => {
      setIsJupiterAvailable(tokens.length > 0);
    });
  }, []);

  // Internal fetch (non-debounced, used by auto-refresh too)
  const fetchQuoteInternal = useCallback(async (
    inputSymbol: string, outputSymbol: string, amount: number, requestId: number
  ) => {
    try {
      setIsLoadingQuote(true);
      setQuoteError(null);

      const result = await jupiterService.getQuote(inputSymbol, outputSymbol, amount);

      if (latestRequestRef.current !== requestId) return;

      if (result) {
        setQuote(result);
        setQuoteError(null);
      } else {
        // Only set error if tokens are valid Solana tokens but quote failed
        setQuote(null);
      }
    } catch (err) {
      if (latestRequestRef.current === requestId) {
        console.error('[Jupiter] Quote fetch error:', err);
        setQuoteError('Erro ao buscar cotação. Tente novamente.');
      }
    } finally {
      if (latestRequestRef.current === requestId) {
        setIsLoadingQuote(false);
      }
    }
  }, []);

  // Debounced quote fetching for user input
  const debouncedFetch = useCallback(
    debounce((inputSymbol: string, outputSymbol: string, amount: number, requestId: number) => {
      fetchQuoteInternal(inputSymbol, outputSymbol, amount, requestId);
    }, 500),
    [fetchQuoteInternal]
  );

  // Auto-refresh interval
  useEffect(() => {
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }

    if (lastParamsRef.current && lastParamsRef.current.amount > 0) {
      refreshIntervalRef.current = setInterval(() => {
        const params = lastParamsRef.current;
        if (!params) return;
        const requestId = Date.now();
        latestRequestRef.current = requestId;
        fetchQuoteInternal(params.input, params.output, params.amount, requestId);
      }, QUOTE_REFRESH_INTERVAL);
    }

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [quote, fetchQuoteInternal]);

  const fetchQuote = useCallback(
    (inputSymbol: string, outputSymbol: string, amount: number) => {
      if (!inputSymbol || !outputSymbol || amount <= 0) {
        setQuote(null);
        setQuoteError(null);
        lastParamsRef.current = null;
        return;
      }

      lastParamsRef.current = { input: inputSymbol, output: outputSymbol, amount };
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
    lastParamsRef.current = null;
  }, []);

  /**
   * Execute swap using the current quote.
   * Signs via Privy's Solana wallet.
   */
  const executeSwap = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (!quote?.rawQuote) {
      return { success: false, error: 'Nenhuma cotação disponível' };
    }

    const solanaAddress = user?.wallet?.address;
    if (!solanaAddress) {
      return { success: false, error: 'Conecte sua carteira para realizar a troca' };
    }

    setIsExecuting(true);

    try {
      const signTransaction = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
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
        lastParamsRef.current = null;
        return { success: true };
      }

      return { success: false, error: result.error || 'Algo deu errado, tente novamente' };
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
