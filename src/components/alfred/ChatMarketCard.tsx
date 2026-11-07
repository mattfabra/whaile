import React, { lazy, Suspense, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TokenStatsWidget } from '@/components/trading/market/TokenStatsWidget';

const SwapDialog = lazy(() => import('@/components/trading/SwapDialog').then(m => ({ default: m.SwapDialog })));

export const ChatMarketCard = React.memo(({ symbol }: { symbol: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2 w-full min-w-0 max-w-full rounded-lg border border-border bg-card p-3">
      <TokenStatsWidget symbol={symbol} compact />
      <Button variant="ghost" size="sm" className="mt-2 h-8 max-w-full gap-1.5 text-xs text-primary" onClick={() => setOpen(true)}>
        Abrir no Swap <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
      </Button>
      {open && <Suspense fallback={null}><SwapDialog open={open} onOpenChange={setOpen} preselectedToken={symbol} /></Suspense>}
    </div>
  );
});
ChatMarketCard.displayName = 'ChatMarketCard';