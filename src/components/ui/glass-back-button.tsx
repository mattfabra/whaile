import React from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** Berry-style circular liquid-glass back control (arrow only). */
export function GlassBackButton({
  onClick,
  className,
  label = "Voltar",
}: {
  onClick: () => void;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "liquid-glass home-glass-pill inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full p-0 text-foreground",
        "hover:bg-transparent hover:text-foreground focus-visible:outline-none focus-visible:ring-0",
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4" strokeWidth={2.25} />
    </button>
  );
}
