
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PortfolioAnalytics } from "./PortfolioAnalytics";
import { TechnicalIndicators } from "./TechnicalIndicators";
import { OnChainData } from "./OnChainData";
import { SmartAlerts } from "./SmartAlerts";
import { TradingTools } from "./TradingTools";
import { InstitutionalTools } from "./InstitutionalTools";
import { 
  BarChart3, Activity, Database, BellRing, TrendingUp, Building
} from "lucide-react";

export const ProDashboard = () => {
  return (
    <Tabs defaultValue="portfolio" className="w-full">
      <TabsList className="grid grid-cols-2 md:grid-cols-6 mb-4 rounded-lg bg-muted/50">
        <TabsTrigger value="portfolio" className="flex items-center gap-1 rounded-md">
          <BarChart3 className="h-4 w-4" />
          <span className="hidden md:inline">Portfolio</span>
        </TabsTrigger>
        <TabsTrigger value="technical" className="flex items-center gap-1 rounded-md">
          <Activity className="h-4 w-4" />
          <span className="hidden md:inline">Técnico</span>
        </TabsTrigger>
        <TabsTrigger value="onchain" className="flex items-center gap-1 rounded-md">
          <Database className="h-4 w-4" />
          <span className="hidden md:inline">On-Chain</span>
        </TabsTrigger>
        <TabsTrigger value="alerts" className="flex items-center gap-1 rounded-md">
          <BellRing className="h-4 w-4" />
          <span className="hidden md:inline">Alertas</span>
        </TabsTrigger>
        <TabsTrigger value="trading" className="flex items-center gap-1 rounded-md">
          <TrendingUp className="h-4 w-4" />
          <span className="hidden md:inline">Trading</span>
        </TabsTrigger>
        <TabsTrigger value="institutional" className="flex items-center gap-1 rounded-md">
          <Building className="h-4 w-4" />
          <span className="hidden md:inline">Institucional</span>
        </TabsTrigger>
      </TabsList>
      
      <TabsContent value="portfolio" className="mt-0 rounded-lg border p-3 bg-card">
        <PortfolioAnalytics />
      </TabsContent>
      
      <TabsContent value="technical" className="mt-0 rounded-lg border p-3 bg-card">
        <TechnicalIndicators />
      </TabsContent>
      
      <TabsContent value="onchain" className="mt-0 rounded-lg border p-3 bg-card">
        <OnChainData />
      </TabsContent>
      
      <TabsContent value="alerts" className="mt-0 rounded-lg border p-3 bg-card">
        <SmartAlerts />
      </TabsContent>
      
      <TabsContent value="trading" className="mt-0 rounded-lg border p-3 bg-card">
        <TradingTools />
      </TabsContent>
      
      <TabsContent value="institutional" className="mt-0 rounded-lg border p-3 bg-card">
        <InstitutionalTools />
      </TabsContent>
    </Tabs>
  );
};
