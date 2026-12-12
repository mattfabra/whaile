import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { TrendingUp, ShoppingCart, PiggyBank, HandCoins } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";

type NavId = "posicoes" | "comprar" | "investir" | "emprestar";

type NavItem = {
  id: NavId;
  label: string;
  path: string;
  icon: React.ElementType;
};

const SPRING = { type: "spring" as const, stiffness: 380, damping: 28, mass: 0.75 };
const STRETCH_SPRING = { type: "spring" as const, stiffness: 260, damping: 22, mass: 0.9 };

function pathToNavId(pathname: string, search: string): NavId | null {
  if (pathname.startsWith("/lending")) return "emprestar";
  if (pathname.startsWith("/comprar-tokens")) return "comprar";
  if (pathname.startsWith("/earn")) {
    const tab = new URLSearchParams(search).get("tab");
    if (tab === "staking") return "investir";
    return "posicoes";
  }
  return null;
}

/**
 * Claude-like floating bottom menu: glass pill + spring lens that stretches while scrubbing.
 * GlassTabs kit is not in-repo; this mirrors that interaction with motion springs.
 */
export const HomeBottomNav: React.FC<{ className?: string; hidden?: boolean }> = ({
  className,
  hidden = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const dragging = useRef(false);
  const pointerId = useRef<number | null>(null);
  const navigatedByPointer = useRef(false);

  const items: NavItem[] = [
    { id: "posicoes", label: t("home.activePositions"), path: "/earn", icon: TrendingUp },
    { id: "comprar", label: t("home.buyTokens"), path: "/comprar-tokens", icon: ShoppingCart },
    { id: "investir", label: t("home.invest"), path: "/earn?tab=staking", icon: PiggyBank },
    { id: "emprestar", label: t("home.lend"), path: "/lending", icon: HandCoins },
  ];

  const activeFromRoute = pathToNavId(location.pathname, location.search);
  const [activeIndex, setActiveIndex] = useState(() => {
    const i = items.findIndex((x) => x.id === activeFromRoute);
    return i >= 0 ? i : 0;
  });
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [tipVisible, setTipVisible] = useState(false);

  const left = useMotionValue(0);
  const width = useMotionValue(48);
  const leftSpring = useSpring(left, reduceMotion ? { duration: 0 } : STRETCH_SPRING);
  const widthSpring = useSpring(width, reduceMotion ? { duration: 0 } : STRETCH_SPRING);
  const tipX = useMotionValue(0);
  const tipXSpring = useSpring(tipX, reduceMotion ? { duration: 0 } : SPRING);

  const measureItem = useCallback((index: number) => {
    const track = trackRef.current;
    const el = itemRefs.current[index];
    if (!track || !el) return null;
    const tr = track.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { left: r.left - tr.left, width: r.width, center: r.left - tr.left + r.width / 2 };
  }, []);

  const snapTo = useCallback(
    (index: number, stretchToward?: number) => {
      const m = measureItem(index);
      if (!m) return;
      const pad = 4;
      let nextLeft = m.left + pad;
      let nextWidth = Math.max(36, m.width - pad * 2);
      if (stretchToward != null && !reduceMotion) {
        const delta = stretchToward - (m.left + m.width / 2);
        const stretch = Math.min(18, Math.abs(delta) * 0.35);
        if (delta > 0) nextWidth += stretch;
        else {
          nextLeft -= stretch;
          nextWidth += stretch;
        }
      }
      left.set(nextLeft);
      width.set(nextWidth);
      tipX.set(m.center);
    },
    [left, measureItem, reduceMotion, tipX, width],
  );

  useEffect(() => {
    const i = items.findIndex((x) => x.id === activeFromRoute);
    if (i >= 0) setActiveIndex(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFromRoute]);

  useEffect(() => {
    const id = requestAnimationFrame(() => snapTo(activeIndex));
    return () => cancelAnimationFrame(id);
  }, [activeIndex, snapTo]);

  useEffect(() => {
    const onResize = () => snapTo(activeIndex);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeIndex, snapTo]);

  const indexFromClientX = useCallback((clientX: number) => {
    const track = trackRef.current;
    if (!track) return 0;
    const tr = track.getBoundingClientRect();
    const x = clientX - tr.left;
    let best = 0;
    let bestDist = Infinity;
    itemRefs.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const c = r.left - tr.left + r.width / 2;
      const d = Math.abs(c - x);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }, []);

  const go = useCallback(
    (index: number) => {
      const item = items[index];
      if (!item) return;
      setActiveIndex(index);
      snapTo(index);
      navigate(item.path);
    },
    [items, navigate, snapTo],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    dragging.current = true;
    pointerId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const i = indexFromClientX(e.clientX);
    setHoverIndex(i);
    setTipVisible(true);
    snapTo(i, e.clientX - (trackRef.current?.getBoundingClientRect().left ?? 0));
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current || pointerId.current !== e.pointerId) return;
    const i = indexFromClientX(e.clientX);
    setHoverIndex(i);
    const trackLeft = trackRef.current?.getBoundingClientRect().left ?? 0;
    snapTo(i, e.clientX - trackLeft);
  };

  const endPointer = (e: React.PointerEvent) => {
    if (!dragging.current || pointerId.current !== e.pointerId) return;
    dragging.current = false;
    pointerId.current = null;
    navigatedByPointer.current = true;
    const i = indexFromClientX(e.clientX);
    setHoverIndex(null);
    setTipVisible(false);
    go(i);
    // Settle stretch with a bounce back to resting width.
    if (!reduceMotion) {
      const m = measureItem(i);
      if (m) {
        void animate(width, Math.max(36, m.width - 8), SPRING);
        void animate(left, m.left + 4, SPRING);
      }
    }
    window.setTimeout(() => {
      navigatedByPointer.current = false;
    }, 0);
  };

  const tipLabel = items[hoverIndex ?? activeIndex]?.label ?? "";
  const filledIndex = tipVisible ? (hoverIndex ?? activeIndex) : activeIndex;

  if (hidden) return null;

  return (
    <div className={cn("relative mx-auto w-full max-w-[340px]", className)}>
      <motion.div
        aria-hidden={!tipVisible}
        initial={false}
        animate={
          tipVisible
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 6 }
        }
        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
        className="pointer-events-none absolute -top-9 left-0 z-10"
        style={{ x: tipXSpring, translateX: "-50%" }}
      >
        <span className="whitespace-nowrap rounded-full bg-background px-2.5 py-1 text-[11px] font-medium text-foreground shadow-md ring-1 ring-border/60">
          {tipLabel}
        </span>
      </motion.div>

      <div
        ref={trackRef}
        role="tablist"
        aria-label="Navegação"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        className={cn(
          "home-bottom-nav liquid-glass relative flex h-14 w-full touch-none items-center justify-between gap-1 rounded-full px-1.5",
          "bg-foreground/[0.08] dark:bg-background/55",
        )}
      >
        <motion.span
          aria-hidden
          className="pointer-events-none absolute top-1.5 bottom-1.5 z-0 rounded-full bg-background shadow-sm ring-1 ring-border/50"
          style={{ left: leftSpring, width: widthSpring }}
        />
        {items.map((item, index) => {
          const Icon = item.icon;
          const on = index === filledIndex;
          return (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              aria-selected={index === activeIndex}
              aria-label={item.label}
              onClick={(e) => {
                // Pointer up already navigated; skip the synthetic click that follows.
                if (dragging.current || navigatedByPointer.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  return;
                }
                e.stopPropagation();
                go(index);
              }}
              className="relative z-10 flex h-11 flex-1 items-center justify-center rounded-full"
            >
              <Icon
                className={cn(
                  "h-[22px] w-[22px] transition-colors duration-150",
                  on ? "text-foreground" : "text-muted-foreground/70",
                )}
                strokeWidth={on ? 0 : 1.75}
                fill={on ? "currentColor" : "none"}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
