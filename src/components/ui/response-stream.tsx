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
  const [displayedText, setDisplayedText] = useState("");
  const displayedRef = useRef("");
  const targetRef = useRef(textStream);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    targetRef.current = textStream;

    if (!textStream.startsWith(displayedRef.current)) {
      displayedRef.current = textStream;
      setDisplayedText(textStream);
      return;
    }

    if (frameRef.current !== null || displayedRef.current.length >= textStream.length) return;

    const tick = () => {
      const target = targetRef.current;
      const current = displayedRef.current;

      if (!target.startsWith(current)) {
        displayedRef.current = target;
        setDisplayedText(target);
        frameRef.current = null;
        return;
      }

      if (current.length >= target.length) {
        frameRef.current = null;
        return;
      }

      const remaining = target.length - current.length;
      // Acompanha o ritmo do modelo: quanto mais texto pendente, maior o passo,
      // para a leitura nunca ficar atrasada em relação à resposta.
      const chunkSize = Math.max(2, Math.min(40, Math.ceil(remaining / 4)));
      const next = target.slice(0, current.length + chunkSize);
      displayedRef.current = next;
      setDisplayedText(next);
      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
  }, [speed, textStream]);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <div className={cn("animate-in fade-in duration-150", className)} aria-live="polite">
      {children(displayedText)}
    </div>
  );
}