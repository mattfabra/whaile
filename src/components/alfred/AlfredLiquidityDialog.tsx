/**
 * AlfredLiquidityDialog
 *
 * Wrapper that opens the full LiquidityZapInDialog in read-only mode when
 * Alfred initiates a liquidity (zap-in) operation. The user already provided
 * the par + amount + source token in chat, so we only let them confirm or
 * cancel — but they still get the complete preview (split, APY simulation,
 * progress animation) of the manual modal.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { LiquidityZapInDialog } from '@/components/earn/LiquidityZapInDialog';
import {
  LiquidityPoolInfo,
  LiquidityPoolKey,
  LIQUIDITY_POOL_KEYS,
  getLiquidityPoolsSkeleton,
  getLiquidityPoolsInfo,
} from '@/services/solana/meteoraLiquidity';
import { ZapSourceToken } from '@/services/solana/meteoraZapIn';
import type { ConfirmationData } from '@/hooks/useAlfredChat';

interface Props {
  data: ConfirmationData;
  onExecute: (data: ConfirmationData) => Promise<void>;
  onCancel: () => void;
}

// Canonicalize a single token symbol to the display form used in pool keys.
function canonicalToken(raw: string): string | null {
  const t = raw.trim().toUpperCase();
  if (!t) return null;
  if (t === 'SOL' || t === 'WSOL') return 'SOL';
  if (t === 'USDC') return 'USDC';
  if (t === 'USDT') return 'USDT';
  if (t === 'BTC' || t === 'WBTC' || t === 'BITCOIN') return 'Bitcoin';
  if (t === 'ETH' || t === 'WETH' || t === 'ETHEREUM') return 'Ethereum';
  return null;
}

/**
 * Robustly resolves the pool key sent by Alfred, tolerating any casing and
 * either token order (SOL/ETH → Ethereum/SOL). Returns null when the pair
 * simply doesn't exist in Whaile — the caller surfaces an error and cancels
 * the flow instead of opening a broken modal.
 */
function resolvePoolKey(data: ConfirmationData): LiquidityPoolKey | null {
  const d: any = data.details || {};
  const raw = String(d.poolKey || d.pool || d.par || '').trim();
  const haystack = `${raw} ${data.summary || ''} ${JSON.stringify(d)}`;

  const pairMatch = haystack.match(/([A-Za-z]{2,10})\s*[\/\-]\s*([A-Za-z]{2,10})/);
  if (!pairMatch) return null;

  const a = canonicalToken(pairMatch[1]);
  const b = canonicalToken(pairMatch[2]);
  if (!a || !b || a === b) return null;

  const direct = `${a}/${b}` as LiquidityPoolKey;
  const reversed = `${b}/${a}` as LiquidityPoolKey;
  if (LIQUIDITY_POOL_KEYS.includes(direct)) return direct;
  if (LIQUIDITY_POOL_KEYS.includes(reversed)) return reversed;
  return null;
}

function extractRawPair(data: ConfirmationData): string {
  const d: any = data.details || {};
  const raw = String(d.poolKey || d.pool || d.par || '').trim();
  if (raw) return raw;
  const m = String(data.summary || '').match(/([A-Za-z]{2,10}\s*[\/\-]\s*[A-Za-z]{2,10})/);
  return m ? m[1] : 'solicitado';
}

function resolveSource(data: ConfirmationData, pool: LiquidityPoolInfo | null): ZapSourceToken {
  const d: any = data.details || {};
  const raw = String(d.sourceToken || d.source || d.pagarCom || d.payWith || '').toUpperCase().trim();
  if (raw === 'USDC') return 'USDC';
  if (raw === 'USDT') return 'USDT';
  if (raw === 'SOL') return 'SOL';
  if (pool && (pool.tokenA.symbol === 'SOL' || pool.tokenB.symbol === 'SOL')) return 'SOL';
  return 'USDC';
}

function resolveAmount(data: ConfirmationData): number {
  const d: any = data.details || {};
  const candidates = [d.amountToken, d.amount, d.quantidade, d.qty];
  for (const c of candidates) {
    const n = parseFloat(String(c ?? '').replace(',', '.').replace(/[^0-9.\-]/g, ''));
    if (n > 0) return n;
  }
  // Fallback: try to extract a number from the summary
  const m = String(data.summary || '').match(/([0-9]+(?:[.,][0-9]+)?)/);
  return m ? parseFloat(m[1].replace(',', '.')) : 0;
}

const SUPPORTED_PAIRS_MSG =
  'Pares disponíveis: SOL/USDT, SOL/USDC, USDT/USDC, Bitcoin/USDC, Bitcoin/SOL, Ethereum/USDC, Ethereum/SOL.';

export const AlfredLiquidityDialog: React.FC<Props> = ({ data, onExecute, onCancel }) => {
  const poolKey = useMemo(() => resolvePoolKey(data), [data]);
  const rawPair = useMemo(() => extractRawPair(data), [data]);

  // Unsupported pair: notify the user with the list of available pairs and
  // cancel the pending confirmation. Do NOT open the modal.
  const notifiedRef = useRef(false);
  useEffect(() => {
    if (poolKey === null && !notifiedRef.current) {
      notifiedRef.current = true;
      toast.error(
        `O par ${rawPair} não está disponível na Whaile. ${SUPPORTED_PAIRS_MSG}`,
        { duration: 9000 },
      );
      onCancel();
    }
  }, [poolKey, rawPair, onCancel]);

  const [pool, setPool] = useState<LiquidityPoolInfo | null>(() => {
    if (!poolKey) return null;
    const skel = getLiquidityPoolsSkeleton().find(p => p.key === poolKey);
    return skel || null;
  });

  // Upgrade to live pool info (APY/TVL) in the background
  useEffect(() => {
    if (!poolKey) return;
    let alive = true;
    (async () => {
      try {
        const all = await getLiquidityPoolsInfo();
        if (!alive) return;
        const live = all.find(p => p.key === poolKey);
        if (live) setPool(live);
      } catch {
        // skeleton is fine
      }
    })();
    return () => { alive = false; };
  }, [poolKey]);

  const source = useMemo(() => resolveSource(data, pool), [data, pool]);
  const sourceAmount = useMemo(() => resolveAmount(data), [data]);

  // Distinguish success-close (LiquidityZapInDialog fires onSuccess THEN onClose)
  // from user-close (Cancelar / clique fora / falha). On success we notify
  // Alfred; on user-close we cancel the pending confirmation.
  const completedRef = useRef(false);

  if (!poolKey) return null;

  return (
    <LiquidityZapInDialog
      open
      onClose={() => { if (!completedRef.current) onCancel(); }}
      pool={pool}
      onSuccess={() => {}}
      onExecute={async () => {
        completedRef.current = true;
        try { await onExecute(data); } catch (_) {}
      }}
      initialSource={source}
      initialSourceAmount={sourceAmount}
      readOnly
    />
  );
};
