import React, { useRef, useState } from "react";
import { DistortionWave } from "distortion-waves";
import { readColorMode } from "@/lib/theme/colorMode";

/**
 * Runs DistortionWave before the real confirm (Privy) continues.
 * Wave is feedback, not a gate: confirm fires shortly after the wave starts.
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
  const palette = readColorMode() === "light" ? "mono" : "ocean";
  return (
    <DistortionWave
      revealed={active}
      type="vertical"
      palette={palette}
      revealedContent={revealedContent}
      overlay={overlay}
      className={className}
      style={{ borderRadius: 16, overflow: "hidden", width: "100%" }}
    >
      {children}
    </DistortionWave>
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
