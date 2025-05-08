
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DashboardHeader } from "./DashboardHeader";
import { LendingTab } from "./LendingTab";
import { BorrowingTab } from "./BorrowingTab";

export function LendingDashboard() {
  const [activeTab, setActiveTab] = useState("lending");
  
  return (
    <div className="w-full">
      <DashboardHeader />
      
      <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="lending">Fornecendo</TabsTrigger>
          <TabsTrigger value="borrowing">Tomando</TabsTrigger>
        </TabsList>
        
        <TabsContent value="lending" className="pt-3">
          <LendingTab />
        </TabsContent>
        
        <TabsContent value="borrowing" className="pt-3">
          <BorrowingTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
