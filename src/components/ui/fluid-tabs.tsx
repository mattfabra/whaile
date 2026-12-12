import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

export interface FluidTabItem {
  id: string;
  label: string;
  icon?: LucideIcon;
}

interface FluidTabsProps {
  tabs: FluidTabItem[];
  value: string;
  className?: string;
  label?: string;
}

export function FluidTabs({ tabs, value, className, label = "Seções" }: FluidTabsProps) {
  const reduceMotion = useReducedMotion();
  const instanceId = React.useId();

  return (
    <TabsList
      aria-label={label}
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      className={cn(
        "mb-6 grid min-h-12 w-full gap-1 rounded-lg border border-border bg-muted/50 p-1",
        className,
      )}
    >

      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = value === tab.id;

        return (
          <TabsTrigger
            key={tab.id}
            value={tab.id}
            className="group relative isolate min-h-10 overflow-hidden rounded-md px-1 py-2 text-muted-foreground shadow-none transition-colors hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground data-[state=active]:shadow-none sm:px-3"
          >
            {isActive && (
              <motion.span
                aria-hidden="true"
                layoutId={`invest-active-pill-${instanceId}`}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 280, damping: 25, mass: 0.8 }
                }
                className="absolute inset-0 -z-10 rounded-md border border-primary/70 bg-primary shadow-sm"
              />
            )}

            <motion.span
              animate={
                reduceMotion || !isActive
                  ? { filter: "blur(0px)" }
                  : { filter: ["blur(0px)", "blur(3px)", "blur(0px)"] }
              }
              transition={{ duration: reduceMotion ? 0 : 0.3, ease: "easeOut" }}
              className="relative z-10 flex min-w-0 items-center justify-center gap-1.5"
            >
              <motion.span
                animate={{ scale: isActive && !reduceMotion ? 1.06 : 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
                className="flex shrink-0 items-center justify-center"
              >
                {Icon && <Icon className="h-4 w-4" />}
              </motion.span>
              <span className="min-w-0 whitespace-nowrap text-[10px] font-semibold sm:text-sm">
                {tab.label}
              </span>
            </motion.span>
          </TabsTrigger>
        );
      })}
    </TabsList>
  );
}