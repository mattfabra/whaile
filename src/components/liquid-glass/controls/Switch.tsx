import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

/**
 * CSS approximation of Liquid Glass Switch (no WebGL / React 19 upgrade).
 * API matches the liquid-glass demo: label, description, checked, onChange.
 */
export type GlassSwitchProps = {
  label?: string;
  description?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  /** Radix-compatible alias used by existing Whaile screens. */
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
};

export function Switch({
  label,
  description,
  checked = false,
  onChange,
  onCheckedChange,
  disabled,
  id,
  className,
}: GlassSwitchProps) {
  const generatedId = React.useId();
  const switchId = id || generatedId;
  const handleChange = onChange || onCheckedChange;

  return (
    <label
      htmlFor={switchId}
      className={cn(
        "flex cursor-pointer items-start justify-between gap-3 select-none",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      {(label || description) && (
        <span className="min-w-0 flex-1 space-y-0.5">
          {label ? <span className="block text-sm font-medium text-foreground">{label}</span> : null}
          {description ? (
            <span className="block text-xs text-muted-foreground">{description}</span>
          ) : null}
        </span>
      )}
      <SwitchPrimitives.Root
        id={switchId}
        checked={checked}
        disabled={disabled}
        onCheckedChange={handleChange}
        className={cn(
          "glass-switch peer inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-white/20",
          "bg-white/10 backdrop-blur-md transition-colors",
          "focus-visible:outline-none focus-visible:ring-0",
          "data-[state=checked]:bg-foreground/90 data-[state=unchecked]:bg-muted",
          "disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <SwitchPrimitives.Thumb
          className={cn(
            "pointer-events-none block h-5 w-5 rounded-full bg-background shadow-md ring-0",
            "transition-transform data-[state=checked]:translate-x-6 data-[state=unchecked]:translate-x-1",
            "data-[state=checked]:bg-background",
          )}
        />
      </SwitchPrimitives.Root>
    </label>
  );
}

export default Switch;
