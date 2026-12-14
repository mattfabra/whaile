/**
 * Hook: useMeteoraZapIn
 *
 * Orchestrates the BRL-based "Zap-in" flow for the Liquidity tab:
 *   - Fetches preview quotes from Jupiter for the two halves of the deposit.
 *   - Validates user balance (source token + 0.07 SOL buffer).
 *   - Executes the multi-step transaction set (swap A, swap B, addLiquidity)
 *     using the existing Privy signing primitives.
 *   - Persists the deposit record in `farming_deposits` (liq-* prefix) so the
 *     Positions tab and existing withdrawal flow keep working unchanged.
 */
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import {
  ZapPoolDescriptor,
  ZapSourceToken,
  ZapInPreview,
  getZapInPreview,
  validateZapInBalance,
  executeZapIn,
  pickDefaultSourceToken,
  getSourceUsdPrice,
} from '@/services/solana/meteoraZapIn';
import { LiquidityPoolKey } from '@/services/solana/meteoraLiquidity';
import type { LiquidityRangeWidth } from '@/services/solana/liquidityRules';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { uiT } from '@/lib/i18n/messages';

const TOKEN_MINTS = {
  USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  USDT: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
};

export interface ZapStep {
  step: 'swap-a' | 'swap-b' | 'add-liquidity';
  state: 'pending' | 'running' | 'done' | 'error';
}

export const useMeteoraZapIn = () => {
  const { address, solBalance, tokens } = useUnifiedWallet();
  const { signVersionedTx, signLegacyTx } = useSolanaSign();

  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [progress, setProgress] = useState<ZapStep[]>([]);

  // Aggregate ALL token accounts matching the canonical mint (handles
  // Token Program + Token-2022 + multiple ATAs / bridged variants).
  const sumByMint = (mint: string) =>
    tokens.filter(t => t.mint === mint).reduce((sum, t) => sum + (t.amount || 0), 0);
  const usdcBalance = sumByMint(TOKEN_MINTS.USDC);
  const usdtBalance = sumByMint(TOKEN_MINTS.USDT);

  const getSolUsdPrice = useCallback(async () => {
    return await getSourceUsdPrice('SOL');
  }, []);

  const buildPreview = useCallback(async (
    pool: ZapPoolDescriptor,
    source: ZapSourceToken,
    sourceAmount: number,
  ): Promise<ZapInPreview | null> => {
    if (sourceAmount <= 0) return null;
    setIsPreviewing(true);
    try {
      return await getZapInPreview(pool, source, sourceAmount);
    } catch (err) {
      console.error('[useMeteoraZapIn] Preview failed:', err);
      return null;
    } finally {
      setIsPreviewing(false);
    }
  }, []);

  const execute = useCallback(async (opts: {
    poolKey: LiquidityPoolKey;
    pool: ZapPoolDescriptor;
    source: ZapSourceToken;
    sourceAmount: number;
    preview: ZapInPreview;
    /** Valor em reais informado pelo usuário — congelado como "Investido". */
    amountBrl?: number;
    /** Persistence overrides — used by the Farming "Cofres" flow */
    persistAs?: { poolName: string; autoCompound: boolean };
    /** Largura da faixa de preço escolhida pelo usuário. */
    rangeWidth?: LiquidityRangeWidth;
    onSignatureSent?: (txSignature: string) => void;
  }): Promise<boolean> => {
    if (!address) {
      toast.error(uiT('toast.connectWalletFirst'));
      return false;
    }

    // Final balance validation right before signing
    const poolContainsSol = opts.pool.tokenA.symbol === 'SOL' || opts.pool.tokenB.symbol === 'SOL';
    const validation = validateZapInBalance(
      opts.source,
      opts.sourceAmount,
      solBalance,
      usdcBalance,
      usdtBalance,
      poolContainsSol,
    );
    if (!validation.ok) {
      toast.error(validation.error || uiT('common.insufficientBalance'), { duration: 9000 });
      return false;
    }


    setIsExecuting(true);
    const initialSteps: ZapStep[] = [];
    if (opts.preview.swapAQuote) initialSteps.push({ step: 'swap-a', state: 'pending' });
    if (opts.preview.swapBQuote) initialSteps.push({ step: 'swap-b', state: 'pending' });
    initialSteps.push({ step: 'add-liquidity', state: 'pending' });
    setProgress(initialSteps);

    try {
      const result = await executeZapIn({
        walletAddress: address,
        poolKey: opts.poolKey,
        source: opts.source,
        sourceAmount: opts.sourceAmount,
        swapAQuote: opts.preview.swapAQuote,
        swapBQuote: opts.preview.swapBQuote,
        signVersionedTx: (tx) => signVersionedTx(tx, address),
        signLegacyTx: (tx: any) => signLegacyTx(tx, address),
        onSignatureSent: opts.onSignatureSent,
        rangeWidth: opts.rangeWidth ?? 'padrao',
        onProgress: (step, state) => {
          setProgress(prev => prev.map(s => (
            s.step === step
              ? { ...s, state: state === 'start' ? 'running' : 'done' }
              : s
          )));
        },
      });

      if (!result.success) {
        toast.error(result.error || uiT('meteora.toast.depositFail'), { duration: 8000 });
        setProgress(prev => prev.map(s => s.state === 'running' ? { ...s, state: 'error' } : s));
        return false;
      }

      // Persist deposit so existing positions/withdraw flow keeps working
      try {
        const poolName = opts.persistAs?.poolName ?? `liq-${opts.poolKey}`;
        const autoCompound = opts.persistAs?.autoCompound ?? false;
        await supabase.from('farming_deposits').insert({
          wallet_address: address,
          pool: poolName,
          amount_token_a: result.amountADeposited,
          amount_token_b: result.amountBDeposited,
          amount_brl: opts.amountBrl && opts.amountBrl > 0 ? opts.amountBrl : null,
          auto_compound: autoCompound,
        });
      } catch (dbErr) {
        console.warn('[useMeteoraZapIn] Failed to persist deposit:', dbErr);
      }

      emitOperationReceipt({
        kind: opts.persistAs?.autoCompound ? 'farming' : 'liquidez',
        title: opts.persistAs?.autoCompound
          ? uiT('meteora.receipt.vaultDeposit')
          : uiT('meteora.receipt.liquidityAdded'),
        detail: opts.persistAs?.autoCompound
          ? uiT('meteora.receipt.autoReinvest')
          : uiT('meteora.receipt.followPositions'),
        txSignature: (result as any)?.txSignature ?? (result as any)?.signature,
      });
      return true;
    } catch (err: any) {
      console.error('[useMeteoraZapIn] Execute error:', err);
      toast.error(err?.message || uiT('meteora.toast.depositFail'), { duration: 8000 });
      return false;
    } finally {
      setIsExecuting(false);
    }
  }, [address, solBalance, usdcBalance, usdtBalance, signLegacyTx, signVersionedTx]);

  const suggestSource = useCallback((
    brlAmount: number,
    usdBrlRate: number,
    solUsdPrice: number,
    poolHasSol: boolean = true,
  ): ZapSourceToken | null => {
    return pickDefaultSourceToken(solBalance, usdcBalance, usdtBalance, brlAmount, usdBrlRate, solUsdPrice, poolHasSol);
  }, [solBalance, usdcBalance, usdtBalance]);

  const resetProgress = useCallback(() => setProgress([]), []);

  return {
    isPreviewing,
    isExecuting,
    progress,
    solBalance,
    usdcBalance,
    usdtBalance,
    buildPreview,
    execute,
    suggestSource,
    resetProgress,
    getSolUsdPrice,
  };
};
