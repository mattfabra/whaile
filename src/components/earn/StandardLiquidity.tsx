import { Suspense, lazy } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const SolanaLiquidityPools = lazy(() => import("@/components/earn/SolanaLiquidityPools").then(m => ({ default: m.SolanaLiquidityPools })));

export const StandardLiquidity = () => {
  return (
    <Suspense fallback={<div className="space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-64 w-full" /></div>}>
      <SolanaLiquidityPools />
    </Suspense>
  );
};
