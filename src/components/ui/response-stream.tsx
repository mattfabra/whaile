import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type ResponseStreamProps = {
  textStream: string;
  speed?: number;
  className?: string;
  children: (displayedText: string) => React.ReactNode;
};

/**
 * Revela somente o trecho novo de uma resposta que continua crescendo.
 * Diferente do exemplo-base, não reinicia a animação a cada token SSE.
 */
export function ResponseStream({
  textStream,
  speed = 72,
  className,
  children,
}: ResponseStreamProps) {
  const [displayedText, setDisplayedText] = useState(textStream);
  const targetRef = useRef(textStream);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    targetRef.current = textStream;

    if (!textStream.startsWith(displayedText)) {
      setDisplayedText(textStream);
      return;
    }

    if (frameRef.current !== null || displayedText.length >= textStream.length) return;

    const tick = () => {
      setDisplayedText((current) => {
        const target = targetRef.current;
        if (!target.startsWith(current)) return target;
        if (current.length >= target.length) {
          frameRef.current = null;
          return current;
        }

        const remaining = target.length - current.length;
        const chunkSize = Math.max(1, Math.min(12, Math.ceil(remaining / 5), Math.round(speed / 18)));
        return target.slice(0, current.length + chunkSize);
      });
      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [displayedText, speed, textStream]);

  return (
    <div className={cn("animate-in fade-in duration-150", className)} aria-live="polite">
      {children(displayedText)}
    </div>
  );
}