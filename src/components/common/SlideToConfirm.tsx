import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SlideToConfirmProps {
  label: string;
  onConfirm: () => void | Promise<void>;
  disabled?: boolean;
  loading?: boolean;
  variant?: "default" | "destructive";
  className?: string;
}

const KNOB = 48;
const PAD = 4;

export const SlideToConfirm: React.FC<SlideToConfirmProps> = ({
  label, onConfirm, disabled = false, loading = false, variant = "default", className,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const startX = useRef(0);
  const [x, setX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [done, setDone] = useState(false);

  const maxX = () => Math.max(0, (trackRef.current?.clientWidth ?? 0) - KNOB - PAD * 2);

  useEffect(() => {
    if (!loading && done) { setDone(false); setX(0); }
  }, [loading, done]);

  const onDown = (e: React.PointerEvent) => {
    if (disabled || loading || done) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    startX.current = e.clientX - x;
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setX(Math.min(maxX(), Math.max(0, e.clientX - startX.current)));
  };
  const finish = useCallback(() => {
    if (!dragging) return;
    setDragging(false);
    const m = maxX();
    if (m > 0 && x >= m * 0.92) {
      setX(m);
      setDone(true);
      try { navigator.vibrate?.(15); } catch { /* ignore */ }
      void onConfirm();
    } else {
      setX(0);
    }
  }, [dragging, x, onConfirm]);

  const active = loading || done;
  const progress = maxX() ? x / maxX() : 0;
  const tone = variant === "destructive" ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground";

  return (
    <div
      ref={trackRef}
      className={cn(
        "relative h-14 w-full select-none overflow-hidden rounded-full border border-border bg-muted/60 touch-none",
        disabled && !active && "opacity-50",
        className,
      )}
      aria-disabled={disabled}
    >
      <div
        className={cn("absolute inset-y-0 left-0 rounded-full", variant === "destructive" ? "bg-destructive/15" : "bg-primary/15")}
        style={{ width: x + KNOB + PAD * 2, transition: dragging ? "none" : "width 250ms ease" }}
      />
      <span
        className="slide-shimmer pointer-events-none absolute inset-0 flex items-center justify-center pl-10 text-sm font-medium text-muted-foreground"
        style={{ opacity: active ? 0 : 1 - progress }}
      >
        {label}
      </span>
      <div
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={(e) => { if (!disabled && !active && (e.key === "Enter" || e.key === " ")) { setDone(true); setX(maxX()); void onConfirm(); } }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        className={cn("absolute top-1 flex items-center justify-center rounded-full shadow-sm", tone, !disabled && !active && "cursor-grab active:cursor-grabbing")}
        style={{ left: PAD, width: KNOB, height: KNOB, transform: `translateX(${x}px)`, transition: dragging ? "none" : "transform 250ms ease" }}
      >
        {active ? <Loader2 className="h-5 w-5 animate-spin" /> : <ChevronRight className="h-5 w-5" />}
      </div>
    </div>
  );
};
