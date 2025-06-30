
import React from "react";
import { DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LendingTabs } from "./LendingTabs";

export function LendingDialog() {
  return (
    <DialogContent className="sm:max-w-md md:max-w-lg">
      <DialogHeader>
        <DialogTitle className="text-xl font-bold text-center">
          📦 Empréstimos e Financiamentos 💸
        </DialogTitle>
      </DialogHeader>
      <LendingTabs />
    </DialogContent>
  );
}
