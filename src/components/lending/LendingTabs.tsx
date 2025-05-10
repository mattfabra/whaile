
import React from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LendingTabContent } from "./LendingTabContent";
import { BorrowingTabContent } from "./BorrowingTabContent";

export function LendingTabs() {
  return (
    <Tabs defaultValue="lending" className="w-full">
      <TabsList className="grid grid-cols-2 mb-4">
        <TabsTrigger value="lending">Emprestar</TabsTrigger>
        <TabsTrigger value="borrowing">Tomar emprestado</TabsTrigger>
      </TabsList>
      <TabsContent value="lending">
        <div className="text-sm text-muted-foreground mb-4">
          Empreste seus tokens para ganhar juros. Quanto maior a demanda, maiores os retornos.
        </div>
        <LendingTabContent />
      </TabsContent>
      <TabsContent value="borrowing">
        <div className="text-sm text-muted-foreground mb-4">
          Tome emprestado tokens usando outros ativos como colateral (LTV fixo de 45%).
        </div>
        <BorrowingTabContent />
      </TabsContent>
    </Tabs>
  );
}
