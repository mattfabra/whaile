
import React from "react";
import { Badge } from "@/components/ui/badge";
import { Tier } from "./types";

// Helper function to get badge data for a tier
export const getTierBadge = (tier: Tier) => {
  switch (tier) {
    case 'contributor':
      return {
        label: '🟢 Contributor',
        className: 'bg-green-500/10 text-green-500',
        textClass: 'text-green-500',
        color: 'green'
      };
    case 'expert':
      return {
        label: '🔵 Expert',
        className: 'bg-blue-500/10 text-blue-500',
        textClass: 'text-blue-500',
        color: 'blue'
      };
    case 'oracle':
      return {
        label: '🟣 Oracle',
        className: 'bg-purple-500/10 text-purple-500',
        textClass: 'text-purple-500',
        color: 'purple'
      };
    case 'core_whale':
      return {
        label: '🔶 Core Whale',
        className: 'bg-amber-500/10 text-amber-500',
        textClass: 'text-amber-500',
        color: 'amber'
      };
    default:
      return {
        label: '🟢 Contributor',
        className: 'bg-green-500/10 text-green-500',
        textClass: 'text-green-500',
        color: 'green'
      };
  }
};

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

// Format date to relative time (e.g., "2 hours ago", "Just now", etc.)
export const formatRelativeDate = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return "Agora";
  }
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} min${diffInMinutes > 1 ? 's' : ''}`;
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} hora${diffInHours > 1 ? 's' : ''}`;
  }
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} dia${diffInDays > 1 ? 's' : ''}`;
  }
  
  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} semana${diffInWeeks > 1 ? 's' : ''}`;
  }
  
  const diffInMonths = Math.floor(diffInDays / 30);
  return `${diffInMonths} ${diffInMonths > 1 ? 'meses' : 'mês'}`;
};

// Format number to make it easier to read (e.g., 1000 -> 1K)
export const formatNumber = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1)}K`;
  }
  return num.toString();
};
