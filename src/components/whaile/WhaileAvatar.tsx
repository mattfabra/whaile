import React, { useEffect, useRef, useState } from "react";
import { Blobatar } from "@blobatar/react";
import { useWatcherEyes } from "./useWatcherEyes";
import { happy, idle, surprised, thinking } from "blobatar/expression";
import "blobatar/motion.css";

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
  const [reaction, setReaction] = useState<AvatarExpression>(idle);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const reactionTimer = useRef<ReturnType<typeof setTimeout>>();
  const [active, setActive] = useState(!document.hidden);
  const activeRef = useRef(!document.hidden);
  useWatcherEyes(wrapperRef, interactive, busy ? thinking : reaction);

  useEffect(() => {
    let visible = true;
    const update = () => {
      const running = visible && !document.hidden;
      activeRef.current = running;
      setActive(running);
      if (!running) {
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
      if (reactionTimer.current) clearTimeout(reactionTimer.current);
    };
  }, []);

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
      onPointerDown={() => react(surprised)}
      onPointerUp={() => react(happy)}
      onPointerCancel={() => setReaction(idle)}
      onPointerLeave={() => !busy && setReaction(idle)}
      aria-hidden="true"
    >
      <Blobatar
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