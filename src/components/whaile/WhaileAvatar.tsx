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

export const WhaileAvatar: React.FC<WhaileAvatarProps> = ({
  size = 40,
  className,
  busy = false,
  interactive = true,
  title = "Whaile",
}) => {
  const { ref, lookAt } = useGaze({ travel: 3.4, lookAt: interactive ? "pointer" : null });
  const [reaction, setReaction] = useState<AvatarExpression>(idle);
  const reactionTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => {
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
  }, []);

  const react = (expression: AvatarExpression) => {
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    setReaction(expression);
    reactionTimer.current = setTimeout(() => setReaction(idle), 900);
  };

  return (
    <span
      className={cn("inline-flex shrink-0 touch-manipulation items-center justify-center", className)}
      onPointerDown={(event) => {
        lookAt({ x: event.clientX, y: event.clientY });
        react(surprised);
      }}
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
        className="block max-h-full max-w-full"
      />
    </span>
  );
};