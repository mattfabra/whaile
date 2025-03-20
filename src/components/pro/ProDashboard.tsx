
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
      <TabsList className="grid grid-cols-2 md:grid-cols-6 mb-4">
        <TabsTrigger value="portfolio" className="flex items-center gap-1">
          <BarChart3 className="h-4 w-4" />
          <span className="hidden md:inline">Portfolio</span>
        </TabsTrigger>
        <TabsTrigger value="technical" className="flex items-center gap-1">
          <Activity className="h-4 w-4" />
          <span className="hidden md:inline">Técnico</span>
        </TabsTrigger>
        <TabsTrigger value="onchain" className="flex items-center gap-1">
          <Database className="h-4 w-4" />
          <span className="hidden md:inline">On-Chain</span>
        </TabsTrigger>
        <TabsTrigger value="alerts" className="flex items-center gap-1">
          <BellRing className="h-4 w-4" />
          <span className="hidden md:inline">Alertas</span>
        </TabsTrigger>
        <TabsTrigger value="trading" className="flex items-center gap-1">
          <TrendingUp className="h-4 w-4" />
          <span className="hidden md:inline">Trading</span>
        </TabsTrigger>
        <TabsTrigger value="institutional" className="flex items-center gap-1">
          <Building className="h-4 w-4" />
          <span className="hidden md:inline">Institucional</span>
        </TabsTrigger>
      </TabsList>
      
      <TabsContent value="portfolio" className="mt-0">
        <PortfolioAnalytics />
      </TabsContent>
      
      <TabsContent value="technical" className="mt-0">
        <TechnicalIndicators />
      </TabsContent>
      
      <TabsContent value="onchain" className="mt-0">
        <OnChainData />
      </TabsContent>
      
      <TabsContent value="alerts" className="mt-0">
        <SmartAlerts />
      </TabsContent>
      
      <TabsContent value="trading" className="mt-0">
        <TradingTools />
      </TabsContent>
      
      <TabsContent value="institutional" className="mt-0">
        <InstitutionalTools />
      </TabsContent>
    </Tabs>
  );
};
