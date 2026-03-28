import { StandardLiquidity } from "./StandardLiquidity";
import { ProtectedLiquidity } from "./ProtectedLiquidity";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Droplets, Shield } from "lucide-react";

export const EarnLiquidity = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-1">Liquidez</h2>
        <p className="text-muted-foreground">Forneça liquidez em pares de moedas e ganhe uma parte das trocas.</p>
      </div>

      <Tabs defaultValue="standard" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="standard" className="flex items-center gap-2">
            <Droplets className="h-4 w-4" />
            Pares de Moedas
          </TabsTrigger>
          <TabsTrigger value="protected" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Com Proteção
          </TabsTrigger>
        </TabsList>
        <TabsContent value="standard">
          <StandardLiquidity />
        </TabsContent>
        <TabsContent value="protected">
          <ProtectedLiquidity />
        </TabsContent>
      </Tabs>
    </div>
  );
};
