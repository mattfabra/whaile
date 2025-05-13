
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Users, ArrowRight, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useInsurancePools } from "@/hooks/useInsurancePools";
import { useP2PInsurance } from "@/hooks/insurance/useP2PInsurance";
import { PoolStatusTable } from "@/components/insurance/components/PoolStatusTable";

const P2PInsurance = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [asset, setAsset] = useState("USDC");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const { pools } = useInsurancePools();
  const { joinP2PInsurancePool } = useP2PInsurance();
  
  // Parse query parameters on mount
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const initialAmount = queryParams.get('amount');
    if (initialAmount) setAmount(initialAmount);
  }, [location.search]);
  
  // Calculate estimated values
  const apy = 8.5; // Default APY
  const parsedAmount = parseFloat(amount) || 0;
  const serviceFee = parsedAmount * 0.01; // 1% service fee
  const estimatedYield = parsedAmount * (apy / 100);
  const estimatedNetYield = estimatedYield - serviceFee;
  
  // Calculate pool share
  const totalPoolValue = 2500000; // Example total value in pool
  const poolShare = parsedAmount > 0 ? (parsedAmount / totalPoolValue) * 100 : 0;
  
  const handleSubmit = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, insira um valor válido para contribuição",
        variant: "destructive"
      });
      return;
    }
    
    setLoading(true);
    try {
      const position = await joinP2PInsurancePool(parseFloat(amount), asset);
      
      if (position) {
        toast({
          title: "Contribuição realizada",
          description: `Você entrou no pool P2P com ${amount} ${asset}`,
        });
        
        // Navigate to insurance dashboard after successful contribution
        setTimeout(() => {
          navigate("/insurance-dashboard");
        }, 1000);
      }
    } catch (error) {
      console.error("Error joining P2P pool:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao processar sua contribuição",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button
        variant="ghost"
        onClick={() => navigate(-1)}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Users className="h-6 w-6 text-indigo-500" />
                <CardTitle>P2P Insurance Pool</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="asset">Selecione o ativo</Label>
                <Select value={asset} onValueChange={setAsset}>
                  <SelectTrigger id="asset">
                    <SelectValue placeholder="Selecione o ativo" />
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
                <Label htmlFor="amount">Valor para contribuir</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="Digite o valor"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              {parsedAmount > 0 && (
                <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">APY Estimado</span>
                    <span className="font-medium text-green-600">{apy}%</span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Pool Share</span>
                    <span>{poolShare.toFixed(4)}%</span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Rendimento Anual</span>
                    <span className="text-green-600">${estimatedYield.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-sm text-red-500">
                    <span>Taxa de Serviço (1%)</span>
                    <span>-${serviceFee.toFixed(2)}</span>
                  </div>

                  <Separator />

                  <div className="flex justify-between font-medium">
                    <span>Rendimento Líquido</span>
                    <span className="text-green-600">${estimatedNetYield.toFixed(2)}</span>
                  </div>
                </div>
              )}

              <div className="flex justify-center">
                <Button
                  onClick={handleSubmit}
                  className="w-full"
                  size="lg"
                  disabled={!amount || parseFloat(amount) <= 0 || loading}
                >
                  {loading ? "Processando..." : "Join Insurance Pool"}
                </Button>
              </div>

              <div className="bg-indigo-50 dark:bg-indigo-950/20 p-3 rounded-md space-y-2">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-indigo-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-indigo-800 dark:text-indigo-300">
                    Ao contribuir para o pool P2P, você fornece liquidez para cobertura de eventos segurados
                    e ganha rendimentos por isso. Você pode resgatar seus ativos e rendimentos a qualquer momento.
                  </p>
                </div>

                <div>
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto text-xs text-indigo-500"
                    onClick={() => navigate("/p2p-insurance-dashboard")}
                  >
                    Ver detalhes do pool <ArrowRight className="h-3 w-3 ml-1" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Pools Disponíveis</CardTitle>
            </CardHeader>
            <CardContent>
              <PoolStatusTable pools={pools} />
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Como funciona o seguro P2P?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                O seguro P2P (Peer-to-Peer) permite que usuários contribuam com ativos para um pool comum
                que oferece cobertura contra diversos riscos. Como contribuidor, você recebe rendimentos
                pelo capital fornecido ao pool.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-muted/30 p-4 rounded-lg">
                  <h3 className="font-medium mb-2">📈 Rendimento</h3>
                  <p className="text-xs text-muted-foreground">
                    Ganhe APY competitivo pelo capital fornecido ao pool, pago diretamente pelos prêmios
                    dos segurados e pelo rendimento do capital não utilizado.
                  </p>
                </div>

                <div className="bg-muted/30 p-4 rounded-lg">
                  <h3 className="font-medium mb-2">🛡️ Mitigação de Risco</h3>
                  <p className="text-xs text-muted-foreground">
                    Os pools são diversificados para minimizar o impacto de grandes sinistros, e os pagamentos
                    só ocorrem após verificação por oracles confiáveis.
                  </p>
                </div>

                <div className="bg-muted/30 p-4 rounded-lg">
                  <h3 className="font-medium mb-2">💸 Liquidez</h3>
                  <p className="text-xs text-muted-foreground">
                    Resgate seu capital e rendimentos a qualquer momento, sujeito à disponibilidade
                    de liquidez do pool e a um período de espera para resgates grandes.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default P2PInsurance;
