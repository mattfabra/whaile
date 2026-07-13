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
import { LiquidityZapInDialog } from '@/components/earn/LiquidityZapInDialog';
import {
  LiquidityPoolInfo,
  LiquidityPoolKey,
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

function resolvePoolKey(data: ConfirmationData): LiquidityPoolKey {
  const d: any = data.details || {};
  const raw = String(d.poolKey || d.pool || d.par || '').trim();
  const summaryStr = (data.summary || '').toLowerCase();
  const haystack = `${JSON.stringify(d).toLowerCase()} ${summaryStr}`;
  const normalized = raw
    .replace(/btc/i, 'Bitcoin').replace(/eth/i, 'Ethereum')
    .replace(/\s+/g, '').toUpperCase();
  const match = haystack.match(/(sol\/usdt|sol\/usdc|usdt\/usdc|bitcoin\/usdc|bitcoin\/sol|ethereum\/usdc|ethereum\/sol|btc\/usdc|btc\/sol|eth\/usdc|eth\/sol)/i);
  const candidate = (normalized || (match ? match[1] : ''))
    .replace(/BTC/i, 'Bitcoin').replace(/ETH/i, 'Ethereum').toUpperCase()
    .replace('BITCOIN', 'Bitcoin').replace('ETHEREUM', 'Ethereum');
  return (candidate || 'SOL/USDT') as LiquidityPoolKey;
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

export const AlfredLiquidityDialog: React.FC<Props> = ({ data, onExecute, onCancel }) => {
  const poolKey = useMemo(() => resolvePoolKey(data), [data]);
  const [pool, setPool] = useState<LiquidityPoolInfo | null>(() => {
    const skel = getLiquidityPoolsSkeleton().find(p => p.key === poolKey);
    return skel || null;
  });

  // Upgrade to live pool info (APY/TVL) in the background
  useEffect(() => {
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
