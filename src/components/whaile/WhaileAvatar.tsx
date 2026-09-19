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
  const { ref, lookAt } = useGaze({ travel: 3.4, lookAt: interactive ? "pointer" : null });
  const [reaction, setReaction] = useState<AvatarExpression>(idle);
  const reactionTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => {
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
  }, []);

  useEffect(() => {
    if (!interactive) return;

    const followPointer = (event: PointerEvent) => {
      lookAt({ x: event.clientX, y: event.clientY });
    };

    window.addEventListener("pointermove", followPointer, { passive: true });
    return () => window.removeEventListener("pointermove", followPointer);
  }, [interactive, lookAt]);

  useEffect(() => {
    if (!interactive || activityKey === undefined || activityKey === "") return;
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      const rect = activeElement.getBoundingClientRect();
      lookAt({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    }
    react(happy, 420);
  }, [activityKey, interactive, lookAt]);

  useEffect(() => {
    if (!interactive) return;
    const respondToTyping = () => react(happy, 420);
    window.addEventListener("whaile:typing", respondToTyping);
    return () => window.removeEventListener("whaile:typing", respondToTyping);
  }, [interactive]);

  const react = (expression: AvatarExpression, duration = 900) => {
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    setReaction(expression);
    reactionTimer.current = setTimeout(() => setReaction(idle), duration);
  };

  return (
    <span
      className={cn("inline-flex shrink-0 touch-manipulation items-center justify-center", className)}
      style={{ width: size, height: size }}
      onPointerDown={(event) => {
        lookAt({ x: event.clientX, y: event.clientY });
        react(surprised);
      }}
      onPointerMove={(event) => lookAt({ x: event.clientX, y: event.clientY })}
      onPointerUp={() => react(happy)}
      onPointerCancel={() => setReaction(idle)}
      onPointerLeave={() => !busy && setReaction(idle)}
      aria-hidden="true"
    >
      <Blobatar
        ref={ref}
        name="fishhhhhhhhhhhhhhhhhhhhhhhhgggggggggggggggg"
        hue={225}
        animate="always"
        expression={busy ? thinking : reaction}
        size={size}
        title={title}
        className="block !h-full !w-full max-h-none max-w-none"
      />
    </span>
  );
};