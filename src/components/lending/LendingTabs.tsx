
import React, { useState } from "react";
import { Card } from "@/components/ui/card";
import { Clock, HandCoins, PiggyBank } from "lucide-react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FluidTabs, type FluidTabItem } from "@/components/ui/fluid-tabs";
import { LendingTabContent } from "./LendingTabContent";
import { useLanguage } from "@/contexts/LanguageContext";

export function LendingTabs() {
  const [activeTab, setActiveTab] = useState("lending");
  const { t } = useLanguage();

  const lendingTabs: FluidTabItem[] = [
    { id: "borrowing", label: t("lending.borrowAlt"), icon: HandCoins },
    { id: "lending", label: t("lending.lend"), icon: PiggyBank },
  ];

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <FluidTabs label={t("lending.sections")} tabs={lendingTabs} value={activeTab} className="mb-4" />
      <TabsContent value="borrowing">
        <Card className="p-8 text-center space-y-4 bg-muted/40 border-dashed">
          <div className="flex justify-center">
            <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center">
              <Clock className="h-7 w-7 text-muted-foreground" />
            </div>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">{t("lending.comingSoon")}</h3>
            <p className="text-sm text-muted-foreground">
              A opção de pegar emprestado com garantia ainda está em preparação. Enquanto isso, você pode emprestar seus tokens na aba "{t("lending.lend")}".
            </p>
          </div>
        </Card>
      </TabsContent>
      <TabsContent value="lending">
        <div className="text-sm text-muted-foreground mb-4">
          Empreste seus tokens para ganhar juros. Quanto maior a demanda, maiores os retornos.
        </div>
        <LendingTabContent />
      </TabsContent>
    </Tabs>
  );
}
