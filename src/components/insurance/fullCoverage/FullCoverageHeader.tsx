
import { CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Package } from "lucide-react";

export const FullCoverageHeader = () => {
  return (
    <CardHeader className="bg-gradient-to-r from-amber-500/10 to-amber-600/5 pb-6">
      <div className="flex items-center gap-2">
        <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-md">
          <Package className="h-6 w-6 text-amber-500" />
        </div>
        <div>
          <CardTitle>Full Coverage Pack</CardTitle>
          <CardDescription className="mt-1">
            Proteção completa para seus ativos digitais com seguro blockchain e P2P combinados
          </CardDescription>
        </div>
      </div>
    </CardHeader>
  );
};
