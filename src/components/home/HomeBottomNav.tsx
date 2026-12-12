import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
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
 * Claude-style bottom nav under the chat pill: bare icon row (no liquid-glass shell),
 * active tab = small solid rounded rect behind a filled icon.
 */
export const HomeBottomNav: React.FC<{ className?: string; hidden?: boolean }> = ({
  className,
  hidden = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();
  const reduceMotion = useReducedMotion();
  const layoutId = useId();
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
  const [tipLeft, setTipLeft] = useState(0);

  useEffect(() => {
    const i = items.findIndex((x) => x.id === activeFromRoute);
    if (i >= 0) setActiveIndex(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFromRoute]);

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

  const tipForIndex = useCallback((index: number) => {
    const track = trackRef.current;
    const el = itemRefs.current[index];
    if (!track || !el) return;
    const tr = track.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setTipLeft(r.left - tr.left + r.width / 2);
  }, []);

  const go = useCallback(
    (index: number) => {
      const item = items[index];
      if (!item) return;
      setActiveIndex(index);
      navigate(item.path);
    },
    [items, navigate],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    dragging.current = true;
    pointerId.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const i = indexFromClientX(e.clientX);
    setHoverIndex(i);
    tipForIndex(i);
    setTipVisible(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current || pointerId.current !== e.pointerId) return;
    const i = indexFromClientX(e.clientX);
    setHoverIndex(i);
    tipForIndex(i);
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
    window.setTimeout(() => {
      navigatedByPointer.current = false;
    }, 0);
  };

  const filledIndex = tipVisible ? (hoverIndex ?? activeIndex) : activeIndex;
  const tipLabel = items[hoverIndex ?? activeIndex]?.label ?? "";

  if (hidden) return null;

  return (
    <div className={cn("relative mx-auto w-full max-w-[320px]", className)}>
      <motion.div
        aria-hidden={!tipVisible}
        initial={false}
        animate={tipVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30 }}
        className="pointer-events-none absolute -top-8 left-0 z-10"
        style={{ left: tipLeft, transform: "translateX(-50%)" }}
      >
        <span className="whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground">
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
        className="home-bottom-nav flex h-12 w-full touch-none items-center justify-between gap-1 bg-transparent px-1"
      >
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
                if (dragging.current || navigatedByPointer.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  return;
                }
                e.stopPropagation();
                go(index);
              }}
              className="relative flex h-11 flex-1 items-center justify-center"
            >
              {on && (
                <motion.span
                  layoutId={`home-nav-active-${layoutId}`}
                  aria-hidden
                  className="absolute inset-y-1 left-1/2 z-0 w-11 -translate-x-1/2 rounded-2xl bg-muted"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 32, mass: 0.7 }
                  }
                />
              )}
              <Icon
                className={cn(
                  "relative z-10 h-[22px] w-[22px]",
                  on ? "text-foreground" : "text-muted-foreground/65",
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
