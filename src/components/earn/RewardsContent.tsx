import { Suspense, lazy } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const RewardsDashboard = lazy(() => 
  import("@/components/dex/mining/RewardsDashboard").then(m => ({ default: m.RewardsDashboard }))
);

const LoadingFallback = () => (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

export default function RewardsContent() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <RewardsDashboard />
    </Suspense>
  );
}
