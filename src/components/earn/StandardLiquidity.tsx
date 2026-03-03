import { Suspense, lazy } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const LiquidityPools = lazy(() => import("@/components/dex/LiquidityPools").then(m => ({ default: m.LiquidityPools })));

export const StandardLiquidity = () => {
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-64 w-full" /></div>}>
      <LiquidityPools />
    </Suspense>
  );
};
