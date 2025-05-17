
import React from "react";
import { Header } from "@/components/layout/Header";
import { 
  Card, 
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Users, Activity } from "lucide-react";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PoolStatusTable } from "@/components/insurance/components/PoolStatusTable";
import { P2PInsuranceHeader } from "@/components/insurance/p2p/P2PInsuranceHeader";
import { P2PContributionForm } from "@/components/insurance/p2p/P2PContributionForm";
import { YieldDetailsCard } from "@/components/insurance/p2p/YieldDetailsCard";
import { useP2PInsurance } from "@/hooks/insurance/useP2PInsurance";

const P2PInsurance = () => {
  const {
    selectedPool,
    setSelectedPool,
    contributionAmount,
    setContributionAmount,
    selectedToken,
    setSelectedToken,
    isLoading,
    pools,
    loading,
    yieldDetails,
    handleJoinPool
  } = useP2PInsurance();
  
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-3xl py-6 space-y-6">
        <P2PInsuranceHeader />
        
        <p className="text-muted-foreground">
          Contribua para pools de seguros P2P e ganhe rendimentos passivos enquanto ajuda a comunidade.
        </p>
        
        <Tabs defaultValue="join-pool" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="join-pool">
              <Users className="h-4 w-4 mr-2" />
              Contribuir para Pool
            </TabsTrigger>
            <TabsTrigger value="pool-status">
              <Activity className="h-4 w-4 mr-2" />
              Status dos Pools
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="join-pool" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Contribuir para Pool P2P
                </CardTitle>
                <CardDescription>
                  Forneça liquidez e ganhe rendimentos de prêmios de seguros
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <P2PContributionForm 
                  pools={pools}
                  selectedPool={selectedPool}
                  setSelectedPool={setSelectedPool}
                  contributionAmount={contributionAmount}
                  setContributionAmount={setContributionAmount}
                  selectedToken={selectedToken}
                  setSelectedToken={setSelectedToken}
                />
                
                <Separator className="my-4" />
                
                <YieldDetailsCard yieldDetails={yieldDetails} />
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  onClick={handleJoinPool}
                  disabled={isLoading || !contributionAmount || parseFloat(contributionAmount) <= 0}
                >
                  {isLoading ? (
                    <>Processando...</>
                  ) : (
                    <>
                      <Users className="mr-2 h-4 w-4" />
                      Join Insurance Pool
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="pool-status" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Status dos Pools</CardTitle>
                <CardDescription>
                  Visão detalhada de todos os pools de seguro P2P disponíveis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PoolStatusTable pools={pools} loading={loading} />
                
                <div className="mt-4 text-xs text-muted-foreground">
                  <ul className="space-y-1">
                    <li><strong>Liquidez Total:</strong> Total de ativos depositados no pool</li>
                    <li><strong>APY:</strong> Rendimento anual percentual estimado</li>
                    <li><strong>Cobertura:</strong> Razão entre ativos e sinistros em % (maior é melhor)</li>
                    <li><strong>Risco:</strong> Classificação de risco baseada em histórico e exposição</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        <InsurancePositionsList />
      </main>
    </div>
  );
};

export default P2PInsurance;
