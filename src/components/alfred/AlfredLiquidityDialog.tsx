/**
 * AlfredLiquidityDialog
 *
 * Wrapper that opens the full LiquidityZapInDialog in read-only mode when
 * Whaile initiates a liquidity (zap-in) operation. The user already provided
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
import { getAllowedSources } from '@/services/solana/liquidityRules';
import type { ConfirmationData } from '@/hooks/useAlfredChat';

interface Props {
  data: ConfirmationData;
  onExecute: (data: ConfirmationData, txSignature: string) => Promise<void>;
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
 * Robustly resolves the pool key sent by Whaile, tolerating any casing and
 * either token order (SOL/ETH Ethereum/SOL). Returns null when the pair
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
  if (raw === 'USDC' || raw === 'USD COIN') return 'USDC';
  if (raw === 'USDT' || raw === 'TETHER') return 'USDT';
  if (raw === 'SOL' || raw === 'SOLANA') return 'SOL';
  const haystack = `${data.summary || ''} ${JSON.stringify(d)}`.toLowerCase();
  if (/pagando\s+com[^.\n]*(?:solana|\bsol\b)|\breais?\s+de\s+(?:solana|sol)\b/.test(haystack)) return 'SOL';
  if (/pagando\s+com[^.\n]*usdc|\breais?\s+de\s+usdc\b/.test(haystack)) return 'USDC';
  if (/pagando\s+com[^.\n]*(?:usdt|tether)|\breais?\s+de\s+(?:usdt|tether)\b/.test(haystack)) return 'USDT';
  if (pool && (pool.tokenA.symbol === 'SOL' || pool.tokenB.symbol === 'SOL')) return 'SOL';
  return 'USDC';
}

function resolveAmount(data: ConfirmationData): number {
  const d: any = data.details || {};
  const candidates = [d.amountToken, d.amount, d.quantidade, d.qty];
  for (const c of candidates) {
    const n = parseTokenAmount(c);
    if (n > 0) return n;
  }
  return 0;
}

function parseTokenAmount(raw: any): number {
  if (raw === null || raw === undefined) return 0;
  const cleaned = String(raw).replace(',', '.').replace(/[^0-9.\-]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function parseLocaleNumber(raw: any): number {
  if (raw === null || raw === undefined) return 0;
  let value = String(raw)
    .replace(/R\$|BRL/gi, '')
    .replace(/\s/g, '')
    .replace(/[^0-9,.-]/g, '');
  if (!value) return 0;

  const lastComma = value.lastIndexOf(',');
  const lastDot = value.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    value = lastComma > lastDot
      ? value.replace(/\./g, '').replace(',', '.')
      : value.replace(/,/g, '');
  } else if (lastComma >= 0) {
    value = value.replace(/\./g, '').replace(',', '.');
  } else if (lastDot >= 0) {
    const parts = value.split('.');
    const last = parts[parts.length - 1];
    if (parts.length > 2 || last.length === 3) value = parts.join('');
  }

  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function formatPlainAmount(value: number): string {
  return Number(value.toFixed(2)).toString();
}

function extractBrlFromText(text: string): number {
  const source = String(text || '');
  const matches = [
    ...source.matchAll(/R\$\s*([0-9][\d.,]*)/gi),
    ...source.matchAll(/([0-9][\d.,]*)\s*(?:reais?|BRL)\b/gi),
  ];
  for (const match of matches) {
    const n = parseLocaleNumber(match[1]);
    if (n > 0) return n;
  }
  return 0;
}

/**
 * Extract the BRL amount the user asked for. Prefer explicit fields
 * (amountBRL / totalBRL) over regex on the summary. Returns a plain numeric
 * string like "10" — the modal's `initialBrlAmount` prop parses it directly.
 */
function resolveBrlAmount(data: ConfirmationData): string {
  const d: any = data.details || {};
  const candidates = [d.amountBRL, d.amountBrl, d.brl, d.totalBRL, d.totalBrl];
  for (const c of candidates) {
    const n = parseLocaleNumber(c);
    if (n > 0) return formatPlainAmount(n);
  }
  // Fallback: look for "R$ 10" or "10 reais" in the summary
  const n = extractBrlFromText(String(data.summary || ''));
  if (n > 0) return formatPlainAmount(n);
  return '';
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

  const source = useMemo(() => {
    const requested = resolveSource(data, pool);
    const allowed = getAllowedSources(poolKey);
    return allowed.includes(requested) ? requested : allowed[0];
  }, [data, pool, poolKey]);
  const brlAmount = useMemo(() => resolveBrlAmount(data), [data]);
  const sourceAmount = useMemo(() => brlAmount ? 0 : resolveAmount(data), [data, brlAmount]);

  // Distinguish success-close (LiquidityZapInDialog fires onSuccess THEN onClose)
  // from user-close (Cancelar / clique fora / falha). On success we notify
  // Whaile; on user-close we cancel the pending confirmation.
  const completedRef = useRef(false);

  if (!poolKey) return null;

  return (
    <LiquidityZapInDialog
      open
      onClose={() => { if (!completedRef.current) onCancel(); }}
      pool={pool}
      onSuccess={() => {}}
      onExecute={async (txSignature) => {
        completedRef.current = true;
        try { await onExecute(data, txSignature); } catch (_) {}
      }}
      initialSource={source}
      initialSourceAmount={sourceAmount > 0 ? sourceAmount : undefined}
      initialBrlAmount={brlAmount || undefined}
      readOnly
    />
  );
};
