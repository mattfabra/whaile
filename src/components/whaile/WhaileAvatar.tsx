import React, { useEffect, useRef, useState } from "react";
import { Blobatar } from "@blobatar/react";
import { useGaze } from "@blobatar/react/gaze";
import { happy, idle, surprised, thinking } from "blobatar/expression";
import "blobatar/motion.css";
import "blobatar/gaze.css";
import { cn } from "@/lib/utils";

type AvatarExpression = typeof idle;

interface WhaileAvatarProps {
  size?: number;
  className?: string;
  busy?: boolean;
  interactive?: boolean;
  title?: string;
}

export const WhaileAvatar = React.memo(function WhaileAvatar({
  size = 40,
  className,
  busy = false,
  interactive = true,
  title = "Whaile",
}: WhaileAvatarProps) {
  const { ref, lookAt } = useGaze({ travel: 4.8, settle: 70, snap: 0.025 });
  const [reaction, setReaction] = useState<AvatarExpression>(idle);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout>>();
  const [active, setActive] = useState(!document.hidden);
  const activeRef = useRef(!document.hidden);
  const pointerFrame = useRef<number | null>(null);
  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  const aim = (point: { x: number; y: number }) => {
    lookAt(point);

    // Blobatar intentionally disables its pointer driver on coarse pointers.
    // Keep touch/keyboard gaze expressive by moving only the eyes group there.
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const wrapper = wrapperRef.current;
    const eyes = wrapper?.querySelector<SVGGElement>(".mo-eyes");
    if (!wrapper || !eyes) return;
    const rect = wrapper.getBoundingClientRect();
    const halfWidth = Math.max(rect.width / 2, 1);
    const halfHeight = Math.max(rect.height / 2, 1);
    const x = Math.max(-1, Math.min(1, (point.x - (rect.left + halfWidth)) / halfWidth));
    const y = Math.max(-1, Math.min(1, (point.y - (rect.top + halfHeight)) / halfHeight));
    eyes.style.animationName = "none";
    eyes.style.translate = `${(x * 4.8).toFixed(2)}px ${(y * 4.8).toFixed(2)}px`;
    eyes.style.transition = "translate 90ms ease-out";
  };

  useEffect(() => {
    let visible = true;
    const update = () => {
      const running = visible && !document.hidden;
      activeRef.current = running;
      setActive(running);
      if (!running) {
        if (pointerFrame.current !== null) cancelAnimationFrame(pointerFrame.current);
        pointerFrame.current = null;
        if (reactionTimer.current) clearTimeout(reactionTimer.current);
        setReaction(idle);
      }
    };
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? false;
      update();
    });
    if (wrapperRef.current) observer?.observe(wrapperRef.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
      if (pointerFrame.current !== null) cancelAnimationFrame(pointerFrame.current);
      if (reactionTimer.current) clearTimeout(reactionTimer.current);
    };
  }, []);

  const scheduleAim = (point: { x: number; y: number }) => {
    if (!interactive || !activeRef.current) return;
    lastPointer.current = point;
    if (pointerFrame.current !== null) return;
    pointerFrame.current = requestAnimationFrame(() => {
      pointerFrame.current = null;
      if (activeRef.current && lastPointer.current) aim(lastPointer.current);
    });
  };
  useEffect(() => {
    if (!interactive || !active) return;
    const followPointer = (event: PointerEvent) => scheduleAim({ x: event.clientX, y: event.clientY });
    window.addEventListener('pointermove', followPointer, { passive: true });
    return () => window.removeEventListener('pointermove', followPointer);
  }, [interactive, active, lookAt]);

  const react = (expression: AvatarExpression, duration = 900) => {
    if (!interactive || !activeRef.current) return;
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    setReaction(expression);
    reactionTimer.current = setTimeout(() => setReaction(idle), duration);
  };

  return (
    <span
      ref={wrapperRef}
      className={cn("inline-flex shrink-0 touch-manipulation items-center justify-center", !active && "[&_*]:![animation-play-state:paused]", className)}
      style={{ width: size, height: size }}
      onPointerDown={(event) => {
        lastPointer.current = { x: event.clientX, y: event.clientY };
        scheduleAim(lastPointer.current);
        react(surprised);
      }}
      onPointerMove={(event) => {
        lastPointer.current = { x: event.clientX, y: event.clientY };
        scheduleAim(lastPointer.current);
      }}
      onPointerUp={() => react(happy)}
      onPointerCancel={() => setReaction(idle)}
      onPointerLeave={() => !busy && setReaction(idle)}
      aria-hidden="true"
    >
      <Blobatar
        ref={ref}
        name="fishhhhhhhhhhhhhhhhhhhhhhhhgggggggggggggggg"
        hue={245}
        animate="always"
        expression={busy ? thinking : reaction}
        size={size}
        title={title}
        className="block !h-full !w-full max-h-none max-w-none"
      />
    </span>
  );
});