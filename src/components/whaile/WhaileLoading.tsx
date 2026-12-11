import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
import { SHOW_WHAILE_MASCOT } from "@/lib/theme/mascot";
import { cn } from "@/lib/utils";

interface WhaileLoadingProps {
  size?: number;
  text?: string;
  variant?: "inline" | "section" | "screen";
  className?: string;
}

export function WhaileLoading({
  size = 64,
  text,
  variant = "section",
  className,
}: WhaileLoadingProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={text || "Carregando..."}
      className={cn(
        "flex items-center justify-center gap-3",
        variant === "inline" ? "inline-flex" : "flex-col",
        variant === "section" && "w-full py-12",
        variant === "screen" && "min-h-screen bg-background p-6",
        className,
      )}
    >
      {SHOW_WHAILE_MASCOT ? (
        <span className="whaile-loading-pulse inline-flex shrink-0" aria-hidden="true">
          <WhaileAvatar size={size} busy={true} interactive={false} />
        </span>
      ) : (
        <span
          className="inline-block shrink-0 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary"
          style={{ width: Math.min(size, 28), height: Math.min(size, 28) }}
          aria-hidden="true"
        />
      )}
      {text && <p className="text-sm text-muted-foreground text-center">{text}</p>}
    </div>
  );
}
