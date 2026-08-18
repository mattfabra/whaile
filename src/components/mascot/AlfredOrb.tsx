import React from "react";
import { cn } from "@/lib/utils";

export type OrbExpression = "idle" | "attentive" | "thinking" | "side" | "happy";

interface AlfredOrbProps {
  expression?: OrbExpression;
  className?: string;
}

/**
 * Mascote circular do Alfred — bolinha azul da Whaile com expressões simples.
 * Puramente visual: nenhuma lógica de chat depende deste componente.
 */
export const AlfredOrb: React.FC<AlfredOrbProps> = ({ expression = "idle", className }) => {
  // geometria dos "olhos" por expressão
  const eyes = (() => {
    switch (expression) {
      case "attentive":
        // olhos redondos e grandes
        return (
          <>
            <ellipse cx="40" cy="52" rx="9" ry="10" fill="hsl(var(--primary-foreground))" opacity="0.95" />
            <ellipse cx="62" cy="52" rx="9" ry="10" fill="hsl(var(--primary-foreground))" opacity="0.95" />
          </>
        );
      case "thinking":
        // olhos deslocados para o lado
        return (
          <>
            <rect x="30" y="40" width="11" height="22" rx="5.5" fill="hsl(var(--primary-foreground))" opacity="0.95" />
            <rect x="52" y="46" width="14" height="10" rx="5" fill="hsl(var(--primary-foreground))" opacity="0.95" />
          </>
        );
      case "side":
        return (
          <>
            <rect x="36" y="38" width="11" height="22" rx="5.5" fill="hsl(var(--primary-foreground))" opacity="0.95" />
            <rect x="60" y="44" width="12" height="9" rx="4.5" fill="hsl(var(--primary-foreground))" opacity="0.95" />
          </>
        );
      case "happy":
        return (
          <>
            <path d="M32 54 q8 -10 16 0" stroke="hsl(var(--primary-foreground))" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M56 54 q8 -10 16 0" stroke="hsl(var(--primary-foreground))" strokeWidth="6" strokeLinecap="round" fill="none" />
          </>
        );
      default:
        return (
          <>
            <rect x="35" y="38" width="12" height="24" rx="6" fill="hsl(var(--primary-foreground))" opacity="0.95" />
            <rect x="57" y="38" width="12" height="24" rx="6" fill="hsl(var(--primary-foreground))" opacity="0.95" />
          </>
        );
    }
  })();

  return (
    <svg
      viewBox="0 0 104 104"
      className={cn("h-6 w-6", expression === "thinking" && "animate-pulse", className)}
      role="img"
      aria-label="Alfred"
    >
      <circle cx="52" cy="52" r="50" fill="hsl(var(--primary))" />
      <g>{eyes}</g>
    </svg>
  );
};

export default AlfredOrb;
