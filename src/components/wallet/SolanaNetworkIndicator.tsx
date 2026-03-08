import React from 'react';
import { Badge } from '@/components/ui/badge';

/**
 * Fixed Solana network indicator — non-interactive.
 * Replaces the old NetworkSwitcher dropdown.
 */
export const SolanaNetworkIndicator: React.FC = () => {
  return (
    <Badge
      variant="outline"
      className="gap-2 px-3 py-1.5 border-purple-500/50 bg-purple-500/10 cursor-default select-none"
    >
      <span className="text-sm">◎</span>
      <span className="text-sm font-medium">Solana</span>
    </Badge>
  );
};
