import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp, 
  Droplets, 
  Vote, 
  BarChart3, 
  Shield,
  Zap,
  Coins,
  AlertTriangle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DEXSwap } from "@/components/dex/DEXSwap";
import { SolanaLiquidityPools } from "@/components/earn/SolanaLiquidityPools";
import { GovernancePanel } from "@/components/dex/GovernancePanel";
import { DEXAnalytics } from "@/components/dex/DEXAnalytics";

interface ProtocolStats {
  name: string;
  tvl: number;
  volume24h: number;
  fees24h: number;
  status: 'online' | 'maintenance' | 'offline';
}

export function DEXIntegration() {
  const { toast } = useToast();
  const [protocols, setProtocols] = useState<ProtocolStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate fetching real DEX protocol data
    const fetchProtocolData = async () => {
      setIsLoading(true);
      try {
        // Mock data - in production, fetch from real APIs
        const mockProtocols: ProtocolStats[] = [
          {
            name: "Uniswap V3",
            tvl: 4200000000,
            volume24h: 1200000000,
            fees24h: 3600000,
            status: 'online'
          },
          {
            name: "PancakeSwap",
            tvl: 2800000000,
            volume24h: 800000000,
            fees24h: 2400000,
            status: 'online'
          },
          {
            name: "SushiSwap",
            tvl: 1500000000,
            volume24h: 400000000,
            fees24h: 1200000,
            status: 'online'
          },
          {
            name: "1inch",
            tvl: 800000000,
            volume24h: 600000000,
            fees24h: 600000,
            status: 'maintenance'
          }
        ];
        
        setProtocols(mockProtocols);
      } catch (error) {
        console.error("Error fetching protocol data:", error);
        toast({
          title: "Erro ao carregar dados",
          description: "Não foi possível carregar dados dos protocolos DEX.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchProtocolData();
    
    // Update every 30 seconds
    const interval = setInterval(fetchProtocolData, 30000);
    return () => clearInterval(interval);
  }, [toast]);

  const totalTVL = protocols.reduce((sum, p) => sum + p.tvl, 0);
  const totalVolume = protocols.reduce((sum, p) => sum + p.volume24h, 0);
  const totalFees = protocols.reduce((sum, p) => sum + p.fees24h, 0);

  const formatCurrency = (value: number): string => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(1)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(1)}M`;
    if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
    return `$${value.toFixed(2)}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-500';
      case 'maintenance': return 'bg-yellow-500';
      case 'offline': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'online': return 'Online';
      case 'maintenance': return 'Manutenção';
      case 'offline': return 'Offline';
      default: return 'Desconhecido';
    }
  };

  return (
    <div className="space-y-6">
      {/* Protocol Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">TVL Total</p>
                <h3 className="text-2xl font-bold">{formatCurrency(totalTVL)}</h3>
              </div>
              <Droplets className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Volume 24h</p>
                <h3 className="text-2xl font-bold">{formatCurrency(totalVolume)}</h3>
              </div>
              <BarChart3 className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taxas 24h</p>
                <h3 className="text-2xl font-bold">{formatCurrency(totalFees)}</h3>
              </div>
              <Coins className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Protocol Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Status dos Protocolos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {protocols.map((protocol) => (
              <div key={protocol.name} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${getStatusColor(protocol.status)}`} />
                  <div>
                    <p className="font-medium">{protocol.name}</p>
                    <p className="text-sm text-muted-foreground">
                      TVL: {formatCurrency(protocol.tvl)}
                    </p>
                  </div>
                </div>
                <Badge variant={protocol.status === 'online' ? 'default' : 'secondary'}>
                  {getStatusText(protocol.status)}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Main DEX Interface */}
      <Tabs defaultValue="swap" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="swap" className="flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Swap
          </TabsTrigger>
          <TabsTrigger value="liquidity" className="flex items-center gap-2">
            <Droplets className="h-4 w-4" />
            Liquidez
          </TabsTrigger>
          <TabsTrigger value="governance" className="flex items-center gap-2">
            <Vote className="h-4 w-4" />
            Governança
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="swap" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <DEXSwap />
            </div>
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Recursos do Swap</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <Shield className="h-5 w-5 text-green-500" />
                    <div>
                      <p className="font-medium">Proteção MEV</p>
                      <p className="text-sm text-muted-foreground">
                        Proteção automática contra ataques MEV
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <TrendingUp className="h-5 w-5 text-blue-500" />
                    <div>
                      <p className="font-medium">Melhor Preço</p>
                      <p className="text-sm text-muted-foreground">
                        Agregação automática de múltiplas DEXs
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <Zap className="h-5 w-5 text-yellow-500" />
                    <div>
                      <p className="font-medium">Gas Otimizado</p>
                      <p className="text-sm text-muted-foreground">
                        Estimativa inteligente de taxas de gas
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="liquidity" className="mt-6">
          <SolanaLiquidityPools />
        </TabsContent>

        <TabsContent value="governance" className="mt-6">
          <GovernancePanel />
        </TabsContent>

        <TabsContent value="analytics" className="mt-6">
          <DEXAnalytics />
        </TabsContent>
      </Tabs>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Ações Rápidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <TrendingUp className="h-6 w-6" />
              <span className="text-sm">Top Gainers</span>
            </Button>
            
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <Droplets className="h-6 w-6" />
              <span className="text-sm">Farm Yields</span>
            </Button>
            
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <Vote className="h-6 w-6" />
              <span className="text-sm">Vote Now</span>
            </Button>
            
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <AlertTriangle className="h-6 w-6" />
              <span className="text-sm">Risk Analysis</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}