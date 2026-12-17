/**
 * Hook: useJupiterSwap (v3 — uses Privy Solana hooks)
 * 
 * Integração exclusiva com Jupiter API para swaps na Solana.
 * Signing via useSolanaSign (official Privy Solana SDK).
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { jupiterService, QuoteResult } from '@/services/solana/jupiterService';
import { VersionedTransaction } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { supabase } from '@/integrations/supabase/client';
import debounce from 'lodash/debounce';
import { JUPITER_BUSY_MESSAGE } from '@/services/solana/jupiterQuoteRequests';
import { uiT } from '@/lib/i18n/messages';
import { SwapV2Error } from '@/services/solana/jupiterSwapV2';

const QUOTE_REFRESH_INTERVAL = 30_000;

interface UseJupiterSwapReturn {
  quote: QuoteResult | null;
  isLoadingQuote: boolean;
  isExecuting: boolean;
  quoteError: string | null;
  fetchQuote: (inputSymbol: string, outputSymbol: string, amount: number) => void;
  executeSwap: () => Promise<{ success: boolean; txSignature?: string; error?: string }>;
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
  const loadingRef = useRef(false);

  const { address } = useUnifiedWallet();
  const { signVersionedTx, validateSignReady } = useSolanaSign();
  const executionIdRef = useRef(0);

  const solanaAddress = address;

  // Load Jupiter token list on mount
  useEffect(() => {
    jupiterService.loadTokenList().then((tokens) => {
      setIsJupiterAvailable(tokens.length > 0);
    }).catch(() => setIsJupiterAvailable(false));
  }, []);

  // Internal fetch
  const fetchQuoteInternal = useCallback(async (
    inputSymbol: string, outputSymbol: string, amount: number, requestId: number
  ) => {
    try {
      loadingRef.current = true;
      setIsLoadingQuote(true);
      setQuoteError(null);
      const result = await jupiterService.getQuote(inputSymbol, outputSymbol, amount, 50, {
        userPublicKey: solanaAddress || undefined,
      });
      if (latestRequestRef.current !== requestId) return;
      if (result) {
        setQuote(result);
        setQuoteError(null);
      } else {
        setQuote(null);
      }
    } catch (err: any) {
      if (latestRequestRef.current === requestId) {
        console.error('[Jupiter] Quote fetch error:', err);
        const msg = err?.message || '';
        if (err instanceof SwapV2Error) {
          setQuoteError(err.message);
        } else if (/429|Too many requests|rate.limit|muitas consultas/i.test(msg)) {
          setQuoteError(JUPITER_BUSY_MESSAGE);
        } else if (/TOKEN_NOT_TRADABLE|not tradable|not supported/i.test(msg)) {
          setQuoteError(uiT('swap.err.notTradable'));
        } else if (/COULD_NOT_FIND_ANY_ROUTE|NO_ROUTES_FOUND|no route/i.test(msg)) {
          setQuoteError(uiT('swap.err.noRoute'));
        } else if (msg.includes('demorou') || msg.includes('AbortError') || msg.includes('timed out')) {
          setQuoteError(uiT('swap.err.quoteTimeout'));
        } else if (msg.includes('Token não encontrado')) {
          setQuoteError(msg);
        } else if (msg.includes('Proxy') || msg.includes('status')) {
          setQuoteError(uiT('swap.err.serviceDown'));
        } else {
          setQuoteError(uiT('swap.err.noQuote'));
        }
        setQuote(null);
      }
    } finally {
      if (latestRequestRef.current === requestId) {
        loadingRef.current = false;
        setIsLoadingQuote(false);
      }
    }
  }, [solanaAddress]);

  const debouncedFetch = useCallback(
    debounce((inputSymbol: string, outputSymbol: string, amount: number, requestId: number) => {
      fetchQuoteInternal(inputSymbol, outputSymbol, amount, requestId);
    }, 500),
    [fetchQuoteInternal]
  );

  useEffect(() => {
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
      refreshIntervalRef.current = setInterval(() => {
        const params = lastParamsRef.current;
        if (!params || document.hidden || loadingRef.current) return;
        const requestId = ++latestRequestRef.current;
        fetchQuoteInternal(params.input, params.output, params.amount, requestId);
      }, QUOTE_REFRESH_INTERVAL);
    return () => { if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current); };
  }, [fetchQuoteInternal]);

  useEffect(() => () => {
    debouncedFetch.cancel?.();
    latestRequestRef.current += 1;
  }, [debouncedFetch]);

  const fetchQuote = useCallback(
    (inputSymbol: string, outputSymbol: string, amount: number) => {
      if (!inputSymbol || !outputSymbol || amount <= 0) {
        debouncedFetch.cancel?.(); latestRequestRef.current += 1;
        loadingRef.current = false; setIsLoadingQuote(false);
        setQuote(null); setQuoteError(null); lastParamsRef.current = null; return;
      }
      lastParamsRef.current = { input: inputSymbol, output: outputSymbol, amount };
      const requestId = ++latestRequestRef.current;
      setQuote(null);
      loadingRef.current = true;
      setIsLoadingQuote(true);
      debouncedFetch(inputSymbol, outputSymbol, amount, requestId);
    },
    [debouncedFetch]
  );

  const clearQuote = useCallback(() => {
    debouncedFetch.cancel?.();
    latestRequestRef.current += 1;
    loadingRef.current = false;
    setIsLoadingQuote(false);
    setQuote(null);
    setQuoteError(null);
    lastParamsRef.current = null;
  }, [debouncedFetch]);

  const executeSwap = useCallback(async (): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
    if (!quote || (quote.source !== 'titan' && !quote.rawQuote)) {
      return { success: false, error: uiT('swap.err.noQuoteAvailable') };
    }
    if (!solanaAddress) return { success: false, error: uiT('swap.err.connectToSwap') };

    // Pre-flight: ensure Privy/wallet are hydrated so we never hang waiting for a signer.
    const ready = validateSignReady(solanaAddress);
    if (ready.ok === false) {
      return { success: false, error: ready.reason };
    }

    // Each call gets a unique id; if a stale call resolves later, it must NOT
    // reset state belonging to a newer call.
    const myExecutionId = ++executionIdRef.current;
    setIsExecuting(true);
    try {
      const signTransaction = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
        return await signVersionedTx(tx, solanaAddress);
      };

      const result = await jupiterService.executeSwap(quote, solanaAddress, signTransaction);

      if (result.success) {
        try {
          const { data: { user: supaUser } } = await supabase.auth.getUser();
          if (supaUser) {
            await supabase.from('transactions').insert({
              user_id: supaUser.id, transaction_type: 'swap',
              from_asset: quote.inputSymbol, to_asset: quote.outputSymbol,
              from_amount: quote.inputAmount, to_amount: quote.outputAmount,
              tx_hash: result.txSignature || null, status: 'confirmed',
              metadata: {
                source: quote.source || 'jupiter',
                priceImpact: quote.priceImpact,
                fee: quote.fee,
                route: quote.route,
              },
            });
          }
        } catch (dbError) { console.warn('[Jupiter] Failed to save transaction to DB:', dbError); }

        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { timestamp: Date.now(), source: 'jupiter-swap-complete', fromCrypto: quote.inputSymbol, toCrypto: quote.outputSymbol, fromAmount: quote.inputAmount, toAmount: quote.outputAmount }
        }));

        setQuote(null);
        lastParamsRef.current = null;
        return { success: true, txSignature: result.txSignature };
      }

      return { success: false, error: result.error || uiT('swap.err.generic') };
    } catch (error: any) {
      console.error('[Jupiter] Execute swap error:', error);
      if (error.message?.includes('cancelada') || error.message?.includes('rejected')) {
        return { success: false, error: uiT('swap.err.userCancelled') };
      }
      return { success: false, error: error.message || uiT('swap.err.generic') };
    } finally {
      // Only the latest execution can clear the spinner — prevents a stale
      // call from forcing isExecuting=false while a newer call is still running.
      if (executionIdRef.current === myExecutionId) {
        setIsExecuting(false);
      }
    }
  }, [quote, solanaAddress, signVersionedTx, validateSignReady]);

  return {
    quote, isLoadingQuote, isExecuting, quoteError,
    fetchQuote, executeSwap, clearQuote, isJupiterAvailable,
  };
};
