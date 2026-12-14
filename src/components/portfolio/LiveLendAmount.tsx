import { useEffect, useRef, useState } from "react";
import NumberTicker from "@/components/ui/number-ticker-02";

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/** Visual-only accrual estimate between on-chain reads; never alters position data. */
export function estimateAccrual(base: number, apyPct: number, elapsedMs: number) {
  if (!(base > 0) || !(apyPct > 0) || !(elapsedMs > 0)) return base;
  return base * Math.pow(1 + apyPct / 100, elapsedMs / YEAR_MS);
}

/**
 * Live amount: anchors on each real reading and grows only at the position's annual rate.
 * ~100ms via rAF when a real APY exists; static otherwise. Reconciles when `observed` updates.
 */
export function useLiveAccrual(observed: number, apyPct: number | null | undefined) {
  const anchor = useRef({ value: observed, at: Date.now() });
  const [live, setLive] = useState(observed);

  useEffect(() => {
    const now = Date.now();
    const shown = estimateAccrual(anchor.current.value, apyPct ?? 0, now - anchor.current.at);
    // Tiny gap below the estimate: hold (no backward jump); real drops (withdrawals) snap to truth.
    const holdsEstimate = observed < shown && shown - observed <= shown * 0.0005;
    anchor.current = { value: holdsEstimate ? shown : observed, at: now };
    setLive(anchor.current.value);
  }, [observed, apyPct]);

  useEffect(() => {
    if (!(apyPct && apyPct > 0) || !(observed > 0)) return;
    let frame = 0;
    let lastPaint = 0;
    const tick = (ts: number) => {
      frame = requestAnimationFrame(tick);
      if (document.hidden) return;
      if (ts - lastPaint < 100) return;
      lastPaint = ts;
      setLive(estimateAccrual(anchor.current.value, apyPct, Date.now() - anchor.current.at));
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [apyPct, observed]);

  return live;
}

export function LiveNumber({
  value,
  decimals,
  prefix,
  suffix,
}: {
  value: number;
  decimals: number;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <NumberTicker
      value={value}
      decimals={decimals}
      prefix={prefix}
      suffix={suffix}
      puff={false}
    />
  );
}
