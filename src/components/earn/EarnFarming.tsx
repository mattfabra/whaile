import { Suspense, lazy } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const FarmingPools = lazy(() => import("@/components/dex/FarmingPools").then(m => ({ default: m.FarmingPools })));

export const EarnFarming = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-1">Grupos de Investimento</h2>
        <p className="text-muted-foreground">Deposite e ganhe rendimento diário de forma simples.</p>
      </div>
      <Suspense fallback={<div className="space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-64 w-full" /></div>}>
        <FarmingPools />
      </Suspense>
    </div>
  );
};
