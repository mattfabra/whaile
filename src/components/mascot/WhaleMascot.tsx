import React from "react";
import { cn } from "@/lib/utils";

export type WhaleMood = "idle" | "looking" | "shy" | "confused" | "happy";

interface WhaleMascotProps {
  mood?: WhaleMood;
  className?: string;
}

/**
 * Mascote baleia da Whaile para as telas de login/onboarding.
 * Apenas feedback visual — não interfere na autenticação.
 */
export const WhaleMascot: React.FC<WhaleMascotProps> = ({ mood = "idle", className }) => {
  const eyeShift = mood === "looking" ? 3 : mood === "confused" ? -2 : 0;

  return (
    <svg
      viewBox="0 0 160 120"
      className={cn(
        "h-20 w-auto transition-transform duration-300",
        mood === "happy" && "animate-[float_1.6s_ease-in-out_infinite]",
        mood === "confused" && "-rotate-6",
        className
      )}
      role="img"
      aria-label="Mascote Whaile"
    >
      {/* jato d'água */}
      <g opacity={mood === "happy" ? 1 : 0.5}>
        <circle cx="58" cy="20" r="4" fill="hsl(var(--primary))" opacity="0.6" />
        <circle cx="66" cy="12" r="3" fill="hsl(var(--primary))" opacity="0.4" />
      </g>

      {/* corpo */}
      <path
        d="M28 70 C28 44 58 32 84 34 C112 36 132 52 138 68 C142 80 132 94 108 96 L52 96 C34 96 28 84 28 70 Z"
        fill="hsl(var(--primary))"
      />
      {/* cauda */}
      <path
        d="M136 66 L156 50 C158 62 158 78 152 88 L134 78 Z"
        fill="hsl(var(--primary))"
        opacity="0.9"
      />
      {/* barriga */}
      <path
        d="M44 88 C60 98 100 98 116 90 C104 96 60 98 44 88 Z"
        fill="hsl(var(--primary-foreground))"
        opacity="0.25"
      />

      {/* olho */}
      {mood === "shy" ? (
        <path
          d={`M${52 + eyeShift} 62 q9 -8 18 0`}
          stroke="hsl(var(--primary-foreground))"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <>
          <circle cx={62} cy={60} r="9" fill="hsl(var(--primary-foreground))" opacity="0.9" />
          <circle cx={62 + eyeShift} cy={mood === "confused" ? 57 : 60} r="4" fill="hsl(var(--primary))" />
        </>
      )}

      {/* boca */}
      <path
        d={
          mood === "happy"
            ? "M46 76 q10 10 22 4"
            : mood === "confused"
            ? "M46 80 q10 -8 22 -2"
            : "M46 78 q10 4 22 0"
        }
        stroke="hsl(var(--primary-foreground))"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
    </svg>
  );
};

export default WhaleMascot;
