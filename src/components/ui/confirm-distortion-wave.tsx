import React, { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Lets the beam angle animate; where unsupported the ring simply stays still.
try {
  (CSS as unknown as { registerProperty?: (d: object) => void }).registerProperty?.({
    name: "--confirm-beam-angle",
    syntax: "<angle>",
    inherits: false,
    initialValue: "0deg",
  });
} catch {
  /* already registered (stylesheet @property or HMR) */
}

/**
 * Confirm feedback: a light beam runs around the border of the whole
 * drawer/dialog (the closest dialog surface). Nothing pictures,
 * bends or filters the content, so every character stays sharp; the content
 * only swaps with a plain fade. Feedback, not a gate: confirm fires shortly after.
 */
export function ConfirmDistortionWave({
  children,
  revealedContent,
  overlay,
  active,
  className,
}: {
  children: React.ReactNode;
  revealedContent: React.ReactNode;
  overlay: React.ReactNode;
  active: boolean;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  // The beam is a pseudo-element of the dialog surface itself (class toggle),
  // so no extra child changes the drawer's own layout selectors.
  useLayoutEffect(() => {
    const frame = hostRef.current?.closest('[role="dialog"]');
    if (!frame || !active) return;
    frame.classList.add("confirm-frame-beam");
    return () => frame.classList.remove("confirm-frame-beam");
  }, [active]);
  // Keep the review's height while signing so the drawer does not jump.
  const reviewRef = useRef<HTMLDivElement | null>(null);
  const reviewHeight = useRef(0);
  useLayoutEffect(() => {
    if (!active && reviewRef.current) reviewHeight.current = reviewRef.current.offsetHeight;
  });
  return (
    <div ref={hostRef} className={cn("w-full min-w-0", className)}>
      {active ? (
        <div className="flex flex-col justify-center animate-in fade-in duration-300" style={{ minHeight: reviewHeight.current || undefined }}>
          {revealedContent}
        </div>
      ) : (
        <div ref={reviewRef}>{children}</div>
      )}
      {overlay}
    </div>
  );
}

export function useConfirmWave(runConfirm: () => void, delayMs = 340) {
  const [active, setActive] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trigger = () => {
    if (active) return;
    setActive(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      runConfirm();
    }, delayMs);
  };

  React.useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return { active, setActive, buttonRef, trigger };
}
