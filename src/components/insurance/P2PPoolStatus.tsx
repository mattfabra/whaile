
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PoolStatusTable } from "./components/PoolStatusTable";
import { InsurancePool } from "@/hooks/useInsurancePools";

// Dados simulados para demonstração
const mockPoolStatus: InsurancePool[] = [
  {
    id: "usdt-pool",
    name: "USDT Pool",
    totalValue: 2500000,
    activeContributors: 123,
    claimsPaid: 15,
    averageAPY: 8.2,
    riskScore: 2,
    coverageRatio: 275,
    tokenAddress: '0x123...456',
    createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(), // 60 days ago
  },
  {
    id: "eth-pool",
    name: "ETH Pool",
    totalValue: 1850000,
    activeContributors: 86,
    claimsPaid: 8,
    averageAPY: 12.5,
    riskScore: 4,
    coverageRatio: 450,
    tokenAddress: '0x789...012',
    createdAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString(), // 120 days ago
  },
  {
    id: "btc-pool",
    name: "BTC Pool",
    totalValue: 3200000,
    activeContributors: 152,
    claimsPaid: 12,
    averageAPY: 7.8,
    riskScore: 3,
    coverageRatio: 150,
    tokenAddress: '0x345...678',
    createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString(), // 45 days ago
  }
];

export function P2PPoolStatus() {
  const [loading, setLoading] = useState(true);
  const [poolStatus, setPoolStatus] = useState<InsurancePool[]>([]);
  const [activeTab, setActiveTab] = useState("status");

  // Simular carregamento de dados
  useEffect(() => {
    const timer = setTimeout(() => {
      setPoolStatus(mockPoolStatus);
      setLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
          <CardTitle>P2P Insurance Pools</CardTitle>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              Atualização em tempo real
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="status">Status dos Pools</TabsTrigger>
            <TabsTrigger value="stats">Estatísticas Gerais</TabsTrigger>
            <TabsTrigger value="user">Minha Participação</TabsTrigger>
          </TabsList>
          
          <TabsContent value="status" className="space-y-4">
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <PoolStatusTable pools={poolStatus} />
            )}
            
            <div className="bg-muted p-4 rounded-lg text-sm mt-4">
              <p className="font-medium mb-2">Sobre o P2P Insurance Pool</p>
              <p className="text-muted-foreground">
                Nossos pools de seguros P2P permitem que usuários se protejam mutuamente contra riscos.
                Parte do valor contribuído é usado para gerar rendimento, enquanto outra parte 
                cobre eventos de sinistro. O APY varia conforme a utilização do pool e o volume total segurado.
              </p>
            </div>
          </TabsContent>
          
          <TabsContent value="stats" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <p className="text-muted-foreground text-sm">Volume Total Segurado</p>
                  <h3 className="text-2xl font-bold mt-1">$12,450,000</h3>
                  <p className="text-xs text-green-500 mt-1">+12.5% este mês</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-muted-foreground text-sm">Total de Sinistros</p>
                  <h3 className="text-2xl font-bold mt-1">28</h3>
                  <p className="text-xs text-green-500 mt-1">98.2% de aprovação</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <p className="text-muted-foreground text-sm">Total de Participantes</p>
                  <h3 className="text-2xl font-bold mt-1">412</h3>
                  <p className="text-xs text-green-500 mt-1">+36 novos esta semana</p>
                </CardContent>
              </Card>
            </div>
            
            <div className="bg-muted p-4 rounded-lg text-sm">
              <p className="font-medium mb-2">Funcionamento do Pool P2P</p>
              <p className="text-muted-foreground">
                Os pools P2P operam sem intermediários tradicionais, distribuindo os custos e benefícios 
                diretamente entre os participantes. Utilizam smart contracts para garantir que sinistros
                legítimos sejam pagos rapidamente, e excedentes retornem como rendimento.
              </p>
            </div>
          </TabsContent>
          
          <TabsContent value="user" className="space-y-4">
            <div className="bg-muted/50 rounded-lg p-6 text-center">
              <p className="text-muted-foreground mb-2">
                Você ainda não está participando de nenhum pool P2P
              </p>
              <p className="text-sm mb-4">
                Contribua para um pool P2P para ver sua participação aqui
              </p>
              <div className="flex justify-center">
                <a href="/p2p-insurance" className="text-primary hover:underline">
                  Ver opções de pools P2P disponíveis
                </a>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
