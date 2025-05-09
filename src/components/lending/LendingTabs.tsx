
import React, { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LendingTabContent } from "./LendingTabContent";
import { BorrowingTabContent } from "./BorrowingTabContent";

export function LendingTabs() {
  const [activeTab, setActiveTab] = useState("lending");

  return (
    <Tabs defaultValue="lending" className="w-full" onValueChange={setActiveTab}>
      <TabsList className="grid grid-cols-2 mb-4">
        <TabsTrigger value="lending">Emprestar Tokens</TabsTrigger>
        <TabsTrigger value="borrowing">Tomar Empréstimo</TabsTrigger>
      </TabsList>
      
      <TabsContent value="lending" className="mt-0 p-0">
        <LendingTabContent />
      </TabsContent>
      
      <TabsContent value="borrowing" className="mt-0 p-0">
        <BorrowingTabContent />
      </TabsContent>
    </Tabs>
  );
}
