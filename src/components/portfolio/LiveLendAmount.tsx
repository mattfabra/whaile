import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { AnimateNumber } from "@/components/ui/animated-blur-number";
import { NumberPuff } from "@/components/ui/number-puff";

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/** Visual-only accrual estimate between on-chain reads; never alters position data. */
export function estimateAccrual(base: number, apyPct: number, elapsedMs: number) {
  if (!(base > 0) || !(apyPct > 0) || !(elapsedMs > 0)) return base;
  return base * Math.pow(1 + apyPct / 100, elapsedMs / YEAR_MS);
}

/** Live amount: anchors on each real reading and grows only at the position's annual rate. */
export function useLiveAccrual(observed: number, apyPct: number | null | undefined, tickMs = 1500) {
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
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setLive(estimateAccrual(anchor.current.value, apyPct, Date.now() - anchor.current.at));
    }, tickMs);
    return () => window.clearInterval(id);
  }, [apyPct, observed, tickMs]);

  return live;
}

export function LiveNumber({ value, decimals, prefix, suffix }: { value: number; decimals: number; prefix?: string; suffix?: string }) {
  const reduced = useReducedMotion();
  return (
    <span className="inline-flex items-baseline gap-1 whitespace-nowrap tabular-nums">
      {prefix && <span>{prefix}</span>}
      <NumberPuff value={value}>
        <AnimateNumber
          value={value}
          locale="pt-BR"
          blur={3}
          duration={reduced ? 0 : 450}
          format={{ style: "decimal", minimumFractionDigits: decimals, maximumFractionDigits: decimals }}
        />
      </NumberPuff>
      {suffix && <span>{suffix}</span>}
    </span>
  );
}
