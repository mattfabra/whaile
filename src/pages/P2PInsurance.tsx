
import React, { useState } from "react";
import { Header } from "@/components/layout/Header";
import { 
  Card, 
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Users, DollarSign, TrendingUp, Activity, ArrowLeft } from "lucide-react";
import { useInsurance } from "@/hooks/useInsurance";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { Separator } from "@/components/ui/separator";
import { useInsurancePools } from "@/hooks/useInsurancePools";
import { PoolStatusTable } from "@/components/insurance/components/PoolStatusTable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";

const P2PInsurance = () => {
  const { createP2PContribution } = useInsurance();
  const { pools, loading } = useInsurancePools();
  const navigate = useNavigate();
  
  const [selectedPool, setSelectedPool] = useState<string>("pool-1");
  const [contributionAmount, setContributionAmount] = useState<string>("");
  const [selectedToken, setSelectedToken] = useState<string>("USDC");
  const [isLoading, setIsLoading] = useState(false);
  
  // Calculate estimated yield based on pool APY
  const calculateYield = () => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount)) return { apy: 0, yield: 0, fee: 0, final: 0 };
    
    const selectedPoolData = pools.find(p => p.id === selectedPool);
    const apy = selectedPoolData?.averageAPY || 8.5;
    const yearlyYield = amount * (apy / 100);
    const serviceFee = yearlyYield * 0.01; // 1% service fee
    const finalYield = yearlyYield - serviceFee;
    
    return {
      apy,
      yield: yearlyYield,
      fee: serviceFee,
      final: finalYield
    };
  };
  
  const yieldDetails = calculateYield();
  
  const handleJoinPool = async () => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    setIsLoading(true);
    try {
      const contribution = await createP2PContribution(selectedPool, amount, selectedToken);
      if (contribution) {
        setContributionAmount("");
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleBack = () => {
    navigate('/');
  };
  
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-3xl py-6 space-y-6">
        <div className="flex items-center">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleBack} 
            className="mr-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Voltar
          </Button>
          <h1 className="text-2xl font-bold">P2P Insurance Pool</h1>
        </div>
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
                <div className="space-y-2">
                  <label className="text-sm font-medium">Selecione o Pool</label>
                  <Select value={selectedPool} onValueChange={setSelectedPool}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o pool" />
                    </SelectTrigger>
                    <SelectContent>
                      {pools.map(pool => (
                        <SelectItem key={pool.id} value={pool.id}>
                          {pool.name} (APY: {pool.averageAPY.toFixed(1)}%)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Token</label>
                    <Select value={selectedToken} onValueChange={setSelectedToken}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o token" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USDC">USDC</SelectItem>
                        <SelectItem value="DAI">DAI</SelectItem>
                        <SelectItem value="USDT">USDT</SelectItem>
                        <SelectItem value="ETH">ETH</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Valor da contribuição</label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        value={contributionAmount}
                        onChange={(e) => setContributionAmount(e.target.value)}
                        className="pl-10"
                        placeholder="Digite o valor"
                      />
                    </div>
                  </div>
                </div>
                
                <Separator className="my-4" />
                
                <div className="bg-muted/30 p-4 rounded-lg space-y-3">
                  <h3 className="font-medium flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Rendimento Estimado
                  </h3>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>APY Estimado</span>
                      <span>{yieldDetails.apy.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Rendimento Anual</span>
                      <span>${yieldDetails.yield.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Taxa de Serviço (1%)</span>
                      <span>${yieldDetails.fee.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-medium">
                      <span>Rendimento Final</span>
                      <span>${yieldDetails.final.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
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
