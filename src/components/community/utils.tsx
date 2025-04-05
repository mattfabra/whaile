
import React from "react";
import { Badge } from "@/components/ui/badge";
import { Tier } from "./types";
import { getTierBadge } from "./utils";

// Helper function to render the badge as a React component
export const renderTierBadge = (tier?: Tier, size: "default" | "xs" = "default") => {
  if (!tier) return null;
  
  const badge = getTierBadge(tier);
  const sizeClass = size === "xs" ? "text-xs py-0 px-1" : "text-sm";
  
  return (
    <div className={`inline-flex items-center rounded ${badge.className} ${sizeClass}`}>
      <span className="px-1.5 py-0.5">{badge.label}</span>
    </div>
  );
};
