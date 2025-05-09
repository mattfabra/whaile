
import React from "react";
import { DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LendingTabs } from "./LendingTabs";

export function LendingDialog() {
  return (
    <DialogContent className="sm:max-w-md md:max-w-lg">
      <DialogHeader>
        <DialogTitle className="text-xl font-bold text-center">
          📦 Empréstimos e Financiamentos 💸
          <p className="text-sm font-normal text-muted-foreground mt-1">
            Empreste cripto para ganhar juros ou tome emprestado com colateral
          </p>
        </DialogTitle>
      </DialogHeader>
      <LendingTabs />
    </DialogContent>
  );
}
