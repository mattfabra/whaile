import { useEffect, useRef, type ReactNode } from "react";

/** Adds motion to numeric content without remounting its digit animation. */
export function NumberPuff({ value, children }: { value: number; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(value);

  useEffect(() => {
    const element = ref.current;
    if (previous.current === value) return;
    previous.current = value;
    if (!element?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const moving = element.animate([
      { filter: "blur(0px)", transform: "translateY(0) scale(1)" },
      { filter: "blur(2px)", transform: "translateY(-1px) scale(1.015)", offset: 0.3 },
      { filter: "blur(0px)", transform: "translateY(0) scale(1)" },
    ], { duration: 220, easing: "ease-out" });
    let settling: Animation | undefined;
    // Restarted by each observed price change; also settles when the finger stops.
    const timer = window.setTimeout(() => {
      moving.cancel();
      settling = element.animate([
        { filter: "blur(1.5px)", transform: "scale(1.012)" },
        { filter: "blur(0px)", transform: "scale(1)" },
      ], { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }, 130);
    return () => { window.clearTimeout(timer); moving.cancel(); settling?.cancel(); };
  }, [value]);

  return <span ref={ref} className="inline-flex origin-left items-baseline tabular-nums">{children}</span>;
}