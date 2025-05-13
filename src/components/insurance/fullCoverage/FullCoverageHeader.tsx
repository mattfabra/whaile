
import React from "react";
import { Package } from "lucide-react";

export function FullCoverageHeader() {
  return (
    <div className="bg-gradient-to-r from-amber-500/20 to-amber-500/5 p-6 border-b">
      <div className="flex items-center gap-3">
        <Package className="h-8 w-8 text-amber-500" />
        <h1 className="text-3xl font-bold">Full Coverage Pack</h1>
      </div>
      <p className="mt-2 text-muted-foreground">
        Proteção Completa para Seus Ativos Digitais
      </p>
    </div>
  );
}
