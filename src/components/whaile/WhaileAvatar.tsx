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
  activityKey?: string | number;
  title?: string;
}

export const WhaileAvatar: React.FC<WhaileAvatarProps> = ({
  size = 40,
  className,
  busy = false,
  interactive = true,
  activityKey,
  title = "Whaile",
}) => {
  const { ref, lookAt } = useGaze({ travel: 4.8, settle: 70, snap: 0.025 });
  const [reaction, setReaction] = useState<AvatarExpression>(idle);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout>>();
  const typingTimer = useRef<ReturnType<typeof setTimeout>>();
  const isTyping = useRef(false);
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

  const lookDownAtKeyboard = () => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    aim({ x: rect.left + rect.width / 2, y: window.innerHeight + rect.height });
  };

  const markTyping = () => {
    isTyping.current = true;
    lookDownAtKeyboard();
    react(happy, 420);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      isTyping.current = false;
      if (lastPointer.current) aim(lastPointer.current);
      else lookAt(null);
    }, 900);
  };

  useEffect(() => () => {
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    if (typingTimer.current) clearTimeout(typingTimer.current);
  }, []);

  useEffect(() => {
    if (!interactive) return;

    const followPointer = (event: PointerEvent) => {
      lastPointer.current = { x: event.clientX, y: event.clientY };
      if (!isTyping.current) aim(lastPointer.current);
    };

    window.addEventListener("pointermove", followPointer, { passive: true });
    return () => window.removeEventListener("pointermove", followPointer);
  }, [interactive, lookAt]);

  useEffect(() => {
    if (!interactive || activityKey === undefined || activityKey === "") return;
    markTyping();
  }, [activityKey, interactive, lookAt]);

  useEffect(() => {
    if (!interactive) return;
    const respondToTyping = () => markTyping();
    window.addEventListener("whaile:typing", respondToTyping);
    return () => window.removeEventListener("whaile:typing", respondToTyping);
  }, [interactive, lookAt]);

  const react = (expression: AvatarExpression, duration = 900) => {
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    setReaction(expression);
    reactionTimer.current = setTimeout(() => setReaction(idle), duration);
  };

  return (
    <span
      ref={wrapperRef}
      className={cn("inline-flex shrink-0 touch-manipulation items-center justify-center", className)}
      style={{ width: size, height: size }}
      onPointerDown={(event) => {
        lastPointer.current = { x: event.clientX, y: event.clientY };
        aim(lastPointer.current);
        react(surprised);
      }}
      onPointerMove={(event) => {
        lastPointer.current = { x: event.clientX, y: event.clientY };
        if (!isTyping.current) aim(lastPointer.current);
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
};