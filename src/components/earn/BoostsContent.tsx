import { Suspense, lazy } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const BoostManager = lazy(() => 
  import("@/components/dex/mining/BoostManager").then(m => ({ default: m.BoostManager }))
);

const LoadingFallback = () => (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

export default function BoostsContent() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <BoostManager />
    </Suspense>
  );
}
