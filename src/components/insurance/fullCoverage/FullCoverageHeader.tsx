
import React from "react";
import { Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function FullCoverageHeader() {
  return (
    <div className="bg-gradient-to-r from-amber-500/20 to-amber-500/5 p-6 border-b">
      <div className="flex items-center gap-3">
        <Package className="h-8 w-8 text-amber-500" />
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold">Full Coverage Pack</h1>
            <Badge variant="outline" className="bg-amber-500/10 border-amber-500/30 text-amber-700">
              Proteção Premium
            </Badge>
          </div>
          <p className="mt-2 text-muted-foreground">
            Proteção Completa para Seus Ativos Digitais
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          <span>NFT exclusivo de apólice</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          <span>Cobertura combinada de alto valor</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          <span>Reembolso rápido via smart contract</span>
        </div>
      </div>
    </div>
  );
}
