import React, { useEffect, useRef, useState } from "react";

const THRESHOLD = 64;
const MAX_PULL = 110;

interface Props {
  onRefresh: () => Promise<unknown>;
  children: React.ReactNode;
}

/**
 * Only the indicator moves. The page and its fixed chat stay anchored on iOS.
 */
export const PullToRefresh: React.FC<Props> = ({ onRefresh, children }) => {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);
  const refreshingRef = useRef(false);

  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      if (refreshingRef.current || window.scrollY > 0 || e.touches.length !== 1) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("[role=dialog], .home-chat-dock, [data-vaul-drawer]")) return;
      startY.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (startY.current == null) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0 || window.scrollY > 0) {
        if (pullRef.current) { pullRef.current = 0; setPull(0); }
        return;
      }
      // Elastic resistance.
      const value = Math.min(MAX_PULL, dy * 0.45);
      pullRef.current = value;
      setDragging(true);
      setPull(value);
    };
    const onEnd = () => {
      if (startY.current == null) return;
      startY.current = null;
      setDragging(false);
      if (pullRef.current >= THRESHOLD) {
        refreshingRef.current = true;
        setRefreshing(true);
        setPull(48);
        Promise.resolve().then(onRefresh)
          .catch(() => undefined)
          .finally(() => {
            refreshingRef.current = false;
            setRefreshing(false);
            pullRef.current = 0;
            setPull(0);
          });
      } else {
        pullRef.current = 0;
        setPull(0);
      }
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [onRefresh]);

  const progress = Math.min(1, pull / THRESHOLD);
  const springTransition = dragging ? "none" : "transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 300ms ease";

  return (
    <div className="relative">
      <div
        aria-hidden={!refreshing}
        className="pointer-events-none absolute inset-x-0 -top-3 z-10 flex justify-center"
        style={{ opacity: refreshing ? 1 : progress, transform: `translateY(${-12 * (1 - progress)}px)`, transition: springTransition }}
      >
        <span className="flex h-8 w-8 items-center justify-center">
          <span className={`apple-refresh-indicator relative h-5 w-5 text-muted-foreground ${refreshing ? "apple-refresh-spinning" : ""}`} aria-hidden="true">
            {Array.from({ length: 12 }, (_, index) => (
              <span key={index} className="absolute left-1/2 top-0 h-1.5 w-0.5 origin-[50%_10px] rounded-full bg-current" style={{ transform: `translateX(-50%) rotate(${index * 30}deg)`, opacity: (index + 1) / 12 }} />
            ))}
          </span>
        </span>
        {refreshing && <span className="sr-only" role="status">Atualizando saldos</span>}
      </div>
      {children}
    </div>
  );
};
