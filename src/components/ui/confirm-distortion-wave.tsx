import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DistortionWave } from "distortion-waves";
import { cn } from "@/lib/utils";

type FrameBox = { left: number; top: number; width: number; height: number; radius: string };

function readFrame(el: Element): FrameBox {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, radius: getComputedStyle(el).borderRadius };
}

/**
 * Confirm feedback: the DistortionWave runs over the whole drawer/dialog (the
 * closest dialog surface) and leaves its colour on the drawer's edges. The wave
 * draws colour only (no picture of the content, no lens), on a clear layer
 * above the drawer, so every character underneath stays sharp. The content
 * swaps with a plain fade. Feedback, not a gate: confirm fires shortly after.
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
  const [box, setBox] = useState<FrameBox | null>(null);
  const [playing, setPlaying] = useState(false);

  // Follow the drawer while the wave is out (the sheet can settle or resize).
  useLayoutEffect(() => {
    const frame = hostRef.current?.closest('[role="dialog"]');
    if (!frame || !active) {
      setBox(null);
      setPlaying(false);
      return;
    }
    let raf = 0;
    let last = "";
    const follow = () => {
      const next = readFrame(frame);
      const key = `${next.left}|${next.top}|${next.width}|${next.height}|${next.radius}`;
      if (key !== last) {
        last = key;
        setBox(next);
      }
      raf = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [active]);

  // The wave runs on the change of `revealed`, so mount first, then play.
  const mounted = box !== null;
  useEffect(() => {
    if (!mounted) return;
    const id = requestAnimationFrame(() => setPlaying(true));
    return () => cancelAnimationFrame(id);
  }, [mounted]);

  // Keep the review's height while signing so the drawer does not jump.
  const reviewRef = useRef<HTMLDivElement | null>(null);
  const reviewHeight = useRef(0);
  useLayoutEffect(() => {
    if (!active && reviewRef.current) reviewHeight.current = reviewRef.current.offsetHeight;
  });

  // Colour only, over the drawer: the white "mono" palette would vanish on a light sheet.
  const palette = "ocean";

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
      {box &&
        createPortal(
          <DistortionWave
            aria-hidden
            revealed={playing}
            type="vertical"
            palette={palette}
            capture={false}
            prewarm={false}
            // The wave leaves from where the confirm button sits, at the bottom.
            source={{ x: box.width * 0.1, y: Math.max(0, box.height - 96), w: box.width * 0.8, h: 48 }}
            style={{
              position: "fixed",
              left: box.left,
              top: box.top,
              width: box.width,
              height: box.height,
              borderRadius: box.radius,
              overflow: "hidden",
              pointerEvents: "none",
              zIndex: 2147483000,
            }}
          >
            <div style={{ width: box.width, height: box.height }} />
          </DistortionWave>,
          document.body,
        )}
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
