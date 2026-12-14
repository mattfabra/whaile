import React, { useEffect, useRef } from "react";
import { getAppScrollY } from "@/lib/layout/appShellScroll";

const THRESHOLD = 64;
const MAX_PULL = 110;

interface Props {
  onRefresh: () => Promise<unknown>;
  children: React.ReactNode;
}

/**
 * Silent gesture. The page and its fixed chat stay anchored on iOS.
 * Uses the mobile app-shell scroller (not window) when present.
 */
export const PullToRefresh: React.FC<Props> = ({ onRefresh, children }) => {
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);
  const refreshingRef = useRef(false);

  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      if (refreshingRef.current || getAppScrollY() > 0 || e.touches.length !== 1) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("[role=dialog], .home-chat-dock, [data-vaul-drawer]")) return;
      startY.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (startY.current == null) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0 || getAppScrollY() > 0) {
        pullRef.current = 0;
        return;
      }
      // Elastic resistance.
      const value = Math.min(MAX_PULL, dy * 0.45);
      pullRef.current = value;
    };
    const onEnd = () => {
      if (startY.current == null) return;
      startY.current = null;
      if (pullRef.current >= THRESHOLD) {
        refreshingRef.current = true;
        Promise.resolve().then(onRefresh)
          .catch(() => undefined)
          .finally(() => {
            refreshingRef.current = false;
            pullRef.current = 0;
          });
      } else {
        pullRef.current = 0;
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

  return (
    <div className="relative">
      {children}
    </div>
  );
};
