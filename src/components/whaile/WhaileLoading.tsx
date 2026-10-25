import { WhaileAvatar } from "@/components/whaile/WhaileAvatar";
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
      <span className="whaile-loading-pulse inline-flex shrink-0" aria-hidden="true">
        <WhaileAvatar size={size} busy={true} interactive={false} />
      </span>
      {text && <p className="text-sm text-muted-foreground text-center">{text}</p>}
    </div>
  );
}