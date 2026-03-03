import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Landmark } from "lucide-react";
import { BrazilAssets } from "./BrazilAssets";
import { USAAssets } from "./USAAssets";

export const EarnRealYield = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-1">Renda Real</h2>
        <p className="text-muted-foreground">Invista em ativos reais e receba rendimento estável.</p>
      </div>

      <Tabs defaultValue="brazil" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="brazil">🇧🇷 Brasil</TabsTrigger>
          <TabsTrigger value="usa">🇺🇸 EUA</TabsTrigger>
        </TabsList>
        <TabsContent value="brazil">
          <BrazilAssets />
        </TabsContent>
        <TabsContent value="usa">
          <USAAssets />
        </TabsContent>
      </Tabs>
    </div>
  );
};
