import React, { lazy, Suspense, useState, useEffect } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MarketSnapshotChart } from '@/components/trading/market/MarketSnapshotChart';
import { preloadSwap } from '@/components/trading/preloadSwap';

const SwapDialog = lazy(() => preloadSwap().then(m => ({ default: m.SwapDialog })));

export const ChatMarketCard = React.memo(({ symbol }: { symbol: string }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => { void preloadSwap().catch(() => {}); }, 500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="mt-2 w-full min-w-0 max-w-full rounded-lg border border-border bg-card p-3">
      <MarketSnapshotChart symbol={symbol} chat />
      <Button variant="ghost" size="sm" className="mt-2 h-8 max-w-full gap-1.5 text-xs text-primary" onPointerEnter={() => { void preloadSwap().catch(() => {}); }} onFocus={() => { void preloadSwap().catch(() => {}); }} onClick={() => { (document.activeElement as HTMLElement | null)?.blur(); setOpen(true); }}>
        Abrir no Swap <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
      </Button>
      {open && <Suspense fallback={null}><SwapDialog open={open} onOpenChange={setOpen} preselectedToken={symbol} /></Suspense>}
    </div>
  );
});
ChatMarketCard.displayName = 'ChatMarketCard';