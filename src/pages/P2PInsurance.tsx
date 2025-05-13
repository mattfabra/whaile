import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { useP2PInsurance } from "@/hooks/insurance/useP2PInsurance";
import { ArrowLeft, Users, AlertCircle, Check, Percent, Wallet, ArrowRight, LineChart } from "lucide-react";

interface PoolState {
  asset: string;
  totalInPool: number;
  apy: number;
  usage: number;
  availableLiquidity: number;
  color: string;
}

const poolsData: PoolState[] = [
  {
    asset: "USDC",
    totalInPool: 1000000,
    apy: 8.5,
    usage: 72,
    availableLiquidity: 280000,
    color: "blue"
  },
  {
    asset: "ETH",
    totalInPool: 500000,
    apy: 12.2,
    usage: 81,
    availableLiquidity: 95000,
    color: "indigo"
  },
  {
    asset: "BTC",
    totalInPool: 750000,
    apy: 7.8,
    usage: 65,
    availableLiquidity: 262500,
    color: "orange"
  },
  {
    asset: "DAI",
    totalInPool: 850000,
    apy: 6.5,
    usage: 58,
    availableLiquidity: 357000,
    color: "yellow"
  }
];

const P2PInsurance = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { joinP2PInsurancePool, loading } = useP2PInsurance();
  
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null);
  const [selectedPool, setSelectedPool] = useState<PoolState | null>(null);
  const [contributionAmount, setContributionAmount] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  
  // Parse query parameters on mount
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const amount = queryParams.get('amount');
    if (amount) {
      setContributionAmount(amount);
    }
  }, [location.search]);
  
  // Update selected pool when asset changes
  useEffect(() => {
    if (selectedAsset) {
      const pool = poolsData.find(pool => pool.asset === selectedAsset);
      setSelectedPool(pool || null);
    } else {
      setSelectedPool(null);
    }
  }, [selectedAsset]);
  
  const calculateContributionDetails = (amount: string, pool: PoolState | null) => {
    if (!amount || isNaN(Number(amount)) || !pool) {
      return {
        estimatedApy: "0.00",
        poolShare: "0.000",
        yearlyYield: "0.00",
        serviceFee: "0.00"
      };
    }
    
    const value = Number(amount);
    const estimatedApy = pool.apy;
    const poolShare = (value / (pool.totalInPool + value)) * 100;
    const yearlyYield = (value * estimatedApy) / 100;
    const serviceFee = value * 0.01; // 1% service fee
    
    return {
      estimatedApy: estimatedApy.toFixed(2),
      poolShare: poolShare.toFixed(3),
      yearlyYield: yearlyYield.toFixed(2),
      serviceFee: serviceFee.toFixed(2)
    };
  };
  
  const handleSelectAsset = (asset: string) => {
    setSelectedAsset(asset);
  };
  
  const handleJoinPool = () => {
    if (!selectedAsset || !contributionAmount || Number(contributionAmount) <= 0) {
      toast({
        title: "Erro",
        description: "Selecione um ativo e digite um valor de contribuição válido",
        variant: "destructive"
      });
      return;
    }
    
    setShowConfirmation(true);
  };
  
  const confirmJoinPool = async () => {
    if (!selectedAsset || !contributionAmount) return;
    
    try {
      const amount = Number(contributionAmount);
      const position = await joinP2PInsurancePool(amount, selectedAsset);
      
      if (position) {
        toast({
          title: "Contribuição realizada",
          description: `Você entrou no pool ${selectedAsset} com ${amount} USD`
        });
        
        setTimeout(() => {
          navigate("/insurance-dashboard");
        }, 1000);
      }
      
      setShowConfirmation(false);
    } catch (error) {
      console.error("Erro ao entrar no pool:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao processar sua contribuição",
        variant: "destructive"
      });
    }
  };
  
  const contributionDetails = calculateContributionDetails(contributionAmount, selectedPool);
  
  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>
      
      <main className="space-y-6">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Users className="h-8 w-8 text-indigo-500" />
            <h1 className="text-3xl font-bold">P2P Insurance Pool</h1>
          </div>
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
            <p className="text-muted-foreground">
              Participe de pools de seguro descentralizado entre pares. 
              Contribua para a proteção coletiva e ganhe rendimentos enquanto seus fundos são usados para cobrir sinistros legítimos.
            </p>
            
            <Button 
              variant="outline" 
              className="text-xs mt-4 md:mt-0 whitespace-nowrap"
              onClick={() => navigate("/p2p-insurance-dashboard")}
            >
              <LineChart className="mr-1 h-3.5 w-3.5" />
              Ver estatísticas detalhadas dos Pools P2P
            </Button>
          </div>
          
          <Card className="mb-8">
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold mb-4">Estado Atual dos Pools</h2>
              
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ativo</TableHead>
                      <TableHead className="text-right">Total no Pool</TableHead>
                      <TableHead className="text-right">APY atual</TableHead>
                      <TableHead className="text-right">Uso (%)</TableHead>
                      <TableHead className="text-right">Liquidez disponível</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {poolsData.map((pool) => (
                      <TableRow key={pool.asset} 
                        className={selectedAsset === pool.asset ? "bg-muted/50" : ""}
                      >
                        <TableCell className="font-medium">{pool.asset}</TableCell>
                        <TableCell className="text-right">
                          ${pool.totalInPool.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right text-green-600">
                          {pool.apy}%
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end">
                            <div className="w-24 h-2 bg-gray-200 rounded-full mr-2">
                              <div
                                className={`h-2 rounded-full bg-${pool.color}-500`}
                                style={{ width: `${pool.usage}%` }}
                              ></div>
                            </div>
                            {pool.usage}%
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          ${pool.availableLiquidity.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant={selectedAsset === pool.asset ? "default" : "outline"}
                            onClick={() => handleSelectAsset(pool.asset)}
                          >
                            {selectedAsset === pool.asset ? "Selecionado" : "Selecionar"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
          
          {selectedAsset && selectedPool && (
            <Card className="mb-8">
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">
                  Contribuir para Pool {selectedAsset}
                </h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">
                      Valor que deseja contribuir ({selectedAsset})
                    </label>
                    <Input
                      type="number"
                      value={contributionAmount}
                      onChange={(e) => setContributionAmount(e.target.value)}
                      placeholder="Digite o valor que deseja contribuir"
                      className="mt-1"
                    />
                  </div>
                  
                  {contributionAmount && Number(contributionAmount) > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <Card className="bg-muted/50">
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center text-sm">
                              <Percent className="h-4 w-4 mr-2 text-green-500" />
                              <span>Estimated APY:</span>
                            </div>
                            <span className="font-medium text-green-600">
                              {contributionDetails.estimatedApy}%
                            </span>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <div className="flex items-center text-sm">
                              <Users className="h-4 w-4 mr-2 text-indigo-500" />
                              <span>Pool Share:</span>
                            </div>
                            <span className="font-medium">
                              {contributionDetails.poolShare}%
                            </span>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <div className="flex items-center text-sm">
                              <Wallet className="h-4 w-4 mr-2 text-yellow-500" />
                              <span>Estimated Yearly Yield:</span>
                            </div>
                            <span className="font-medium text-green-600">
                              ${contributionDetails.yearlyYield}
                            </span>
                          </div>
                          
                          <div className="flex items-center justify-between pt-2 border-t">
                            <div className="flex items-center text-sm">
                              <span>Service Fee (1%):</span>
                            </div>
                            <span className="font-medium">
                              ${contributionDetails.serviceFee}
                            </span>
                          </div>
                        </CardContent>
                      </Card>
                      
                      <div className="space-y-4">
                        <div className="bg-blue-50 dark:bg-blue-950/30 p-3 rounded-lg border border-blue-100 dark:border-blue-900">
                          <h4 className="text-sm font-medium flex items-center gap-1 text-blue-800 dark:text-blue-400">
                            <Check className="h-4 w-4" />
                            Benefícios do Pool {selectedAsset}
                          </h4>
                          <ul className="mt-2 text-sm space-y-1 text-blue-700 dark:text-blue-300">
                            <li>• Ganhe {selectedPool.apy}% APY enquanto protege seus ativos</li>
                            <li>• Diversifique seu portfólio com rendimento fixo</li>
                            <li>• Saque seus fundos a qualquer momento</li>
                          </ul>
                        </div>
                        
                        <Button 
                          onClick={handleJoinPool} 
                          className="w-full"
                          disabled={!contributionAmount || Number(contributionAmount) <= 0 || loading}
                        >
                          Join Insurance Pool
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Ao contribuir para um pool P2P, você está participando de um fundo mútuo descentralizado. 
                  Seus fundos ajudam a cobrir sinistros legítimos, e em troca você recebe rendimentos gerados pela não utilização dos fundos.
                </p>
              </div>
            </CardContent>
          </Card>
        </Card>
      </main>
      
      {/* Confirmation Dialog */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Contribuição</DialogTitle>
            <DialogDescription>
              Verifique os detalhes antes de confirmar sua contribuição para o pool.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {selectedPool && (
              <div className="bg-muted p-4 rounded-md space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pool:</span>
                  <span className="font-medium">{selectedAsset}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Contribuição:</span>
                  <span className="font-medium">${contributionAmount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">APY Esperado:</span>
                  <span className="font-medium text-green-600">{contributionDetails.estimatedApy}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taxa de Serviço (1%):</span>
                  <span className="font-medium">${contributionDetails.serviceFee}</span>
                </div>
                <div className="pt-2 border-t mt-2">
                  <div className="flex justify-between">
                    <span className="font-medium">Rendimento Anual Estimado:</span>
                    <span className="font-medium text-green-600">${contributionDetails.yearlyYield}</span>
                  </div>
                </div>
              </div>
            )}
            
            <div className="text-sm text-muted-foreground">
              <p>
                Ao confirmar esta contribuição, você concorda em participar do pool de seguro P2P {selectedAsset}. 
                Seus fundos serão bloqueados no contrato inteligente do pool, mas poderão ser resgatados a qualquer momento.
              </p>
            </div>
          </div>
          
          <DialogFooter className="flex justify-between gap-3">
            <Button
              variant="outline"
              onClick={() => setShowConfirmation(false)}
            >
              Cancelar
            </Button>
            <Button 
              onClick={confirmJoinPool}
              disabled={loading}
            >
              {loading ? "Processando..." : "Confirmar Contribuição"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default P2PInsurance;
