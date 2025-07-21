import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  TrendingUp, 
  DollarSign, 
  Users, 
  Shield,
  BarChart3,
  PieChart,
  Activity
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart as RechartsPieChart, 
  Pie,
  Cell 
} from "recharts";

const mockPerformanceData = [
  { month: 'Jan', apy: 8.2, tvl: 1200000, claims: 15 },
  { month: 'Feb', apy: 8.5, tvl: 1350000, claims: 12 },
  { month: 'Mar', apy: 8.8, tvl: 1500000, claims: 18 },
  { month: 'Apr', apy: 8.3, tvl: 1650000, claims: 14 },
  { month: 'May', apy: 8.7, tvl: 1800000, claims: 16 },
  { month: 'Jun', apy: 9.1, tvl: 2000000, claims: 13 }
];

const riskDistribution = [
  { name: 'Smart Contract', value: 35, color: '#8884d8' },
  { name: 'Exchange Hack', value: 25, color: '#82ca9d' },
  { name: 'Oracle Failure', value: 20, color: '#ffc658' },
  { name: 'Private Key Loss', value: 15, color: '#ff7c7c' },
  { name: 'Others', value: 5, color: '#8dd1e1' }
];

export const PoolAnalytics = () => {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Analytics dos Pools
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="performance">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="risk">Análise de Risco</TabsTrigger>
            <TabsTrigger value="claims">Sinistros</TabsTrigger>
            <TabsTrigger value="liquidity">Liquidez</TabsTrigger>
          </TabsList>

          <TabsContent value="performance" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">APY Médio</p>
                      <p className="text-2xl font-bold">8.6%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-blue-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">TVL Total</p>
                      <p className="text-2xl font-bold">$4.5M</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-purple-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Participantes</p>
                      <p className="text-2xl font-bold">483</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-orange-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Cobertura</p>
                      <p className="text-2xl font-bold">285%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Performance dos Pools (6 meses)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={mockPerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="apy" stroke="#8884d8" strokeWidth={2} name="APY %" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="risk" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Distribuição de Riscos</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <RechartsPieChart>
                      <Pie
                        data={riskDistribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {riskDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Score de Risco por Pool</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { name: "DeFi Coverage Pool", score: 3, trend: "stable" },
                      { name: "Exchange Protection", score: 2, trend: "improving" },
                      { name: "Private Key Coverage", score: 7, trend: "worsening" }
                    ].map((pool) => (
                      <div key={pool.name} className="flex justify-between items-center">
                        <span className="text-sm">{pool.name}</span>
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${
                            pool.score <= 3 ? 'bg-green-500' : 
                            pool.score <= 6 ? 'bg-yellow-500' : 'bg-red-500'
                          }`} />
                          <span className="text-sm font-medium">{pool.score}/10</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="claims">
            <div className="text-center py-8 text-muted-foreground">
              <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Analytics de sinistros</p>
              <p className="text-sm">Estatísticas detalhadas sobre aprovações, rejeições e payouts</p>
            </div>
          </TabsContent>

          <TabsContent value="liquidity">
            <div className="text-center py-8 text-muted-foreground">
              <PieChart className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Análise de liquidez</p>
              <p className="text-sm">Métricas sobre entrada e saída de fundos dos pools</p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
