import { AdvancedTradingHub } from "@/components/trading/AdvancedTradingHub";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Target, Copy, BarChart3 } from "lucide-react";

const AdvancedTrading = () => {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Advanced Trading
          </h1>
          <p className="text-muted-foreground">
            Professional trading tools and advanced strategies
          </p>
        </div>
        <Badge variant="secondary" className="px-3 py-1">
          <TrendingUp className="w-4 h-4 mr-2" />
          Pro Tools
        </Badge>
      </div>

      <Tabs defaultValue="hub" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="hub" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Trading Hub
          </TabsTrigger>
          <TabsTrigger value="options" className="flex items-center gap-2">
            <Target className="w-4 h-4" />
            Options
          </TabsTrigger>
          <TabsTrigger value="futures" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Futures
          </TabsTrigger>
          <TabsTrigger value="copy" className="flex items-center gap-2">
            <Copy className="w-4 h-4" />
            Copy Trading
          </TabsTrigger>
        </TabsList>

        <TabsContent value="hub" className="space-y-6">
          <AdvancedTradingHub />
        </TabsContent>

        <TabsContent value="options" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Options Trading</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Target className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Options trading interface coming soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="futures" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Futures Trading</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <TrendingUp className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Futures trading interface coming soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="copy" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Copy Trading</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Copy className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">Copy trading platform coming soon</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdvancedTrading;