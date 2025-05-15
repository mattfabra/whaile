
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
import { Shield, DollarSign, Coins, Zap, ArrowLeft } from "lucide-react";
import { useInsurance } from "@/hooks/useInsurance";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { RiskType, riskTypeNames } from "@/services/insurance/types";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";

const BlockchainInsurance = () => {
  const { createBlockchainPolicy } = useInsurance();
  const navigate = useNavigate();
  
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  const [riskType, setRiskType] = useState<RiskType>("smartContract");
  const [duration, setDuration] = useState<number>(30 * 24 * 60 * 60); // 30 days in seconds
  const [isLoading, setIsLoading] = useState(false);
  
  const calculatePremium = () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount)) return { base: 0, oracle: 0, network: 0, total: 0 };
    
    const basePremium = amount * 0.05; // 5%
    const oracleFee = amount * 0.005; // 0.5%
    const networkFee = amount * 0.0025; // 0.25%
    const totalPremium = basePremium + oracleFee + networkFee;
    
    return {
      base: basePremium,
      oracle: oracleFee,
      network: networkFee,
      total: totalPremium
    };
  };
  
  const premiumDetails = calculatePremium();
  
  const handlePurchase = async () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    setIsLoading(true);
    try {
      const policy = await createBlockchainPolicy(amount, riskType, duration);
      if (policy) {
        setCoverageAmount("");
        toast({
          title: "Seguro blockchain adquirido",
          description: `Você adquiriu uma cobertura de $${amount.toFixed(2)} contra ${riskTypeNames[riskType]}.`,
        });
      }
    } catch (error) {
      toast({
        title: "Erro ao adquirir seguro",
        description: "Ocorreu um erro ao processar sua solicitação.",
        variant: "destructive",
      });
      console.error("Purchase error:", error);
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
          <h1 className="text-2xl font-bold">Blockchain Insurance</h1>
        </div>
        <p className="text-muted-foreground">
          Proteja seus ativos contra eventos específicos via smart contracts com verificação automatizada por oracles.
        </p>
        
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Nova Apólice
                </CardTitle>
                <CardDescription>
                  Configure sua apólice de seguro baseada em blockchain
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Valor a proteger (USD)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="number"
                      value={coverageAmount}
                      onChange={(e) => setCoverageAmount(e.target.value)}
                      className="pl-10"
                      placeholder="Digite o valor que deseja proteger"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tipo de Risco</label>
                  <Select value={riskType} onValueChange={(value) => setRiskType(value as RiskType)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o tipo de risco" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(riskTypeNames).map(([key, name]) => (
                        <SelectItem key={key} value={key}>{name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Duração</label>
                  <Select 
                    value={duration.toString()} 
                    onValueChange={(value) => setDuration(parseInt(value))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a duração" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={(30 * 24 * 60 * 60).toString()}>30 dias</SelectItem>
                      <SelectItem value={(90 * 24 * 60 * 60).toString()}>90 dias</SelectItem>
                      <SelectItem value={(180 * 24 * 60 * 60).toString()}>180 dias</SelectItem>
                      <SelectItem value={(365 * 24 * 60 * 60).toString()}>1 ano</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Separator className="my-4" />
                
                <div className="bg-muted/30 p-4 rounded-lg space-y-3">
                  <h3 className="font-medium flex items-center gap-2">
                    <Coins className="h-4 w-4" />
                    Prêmio Calculado
                  </h3>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Base Premium (5%)</span>
                      <span>${premiumDetails.base.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Taxa de Oracle (0.5%)</span>
                      <span>${premiumDetails.oracle.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Taxa de Rede (0.25%)</span>
                      <span>${premiumDetails.network.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-medium">
                      <span>Total a pagar</span>
                      <span>${premiumDetails.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  onClick={handlePurchase}
                  disabled={isLoading || !coverageAmount || parseFloat(coverageAmount) <= 0}
                >
                  {isLoading ? (
                    <>Processando...</>
                  ) : (
                    <>
                      <Zap className="mr-2 h-4 w-4" />
                      Purchase Insurance & Mint Policy NFT
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </div>
          
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Por que usar Blockchain Insurance?</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm space-y-2">
                  <li className="flex items-start gap-2">
                    <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                      <Shield className="h-3 w-3 text-primary" />
                    </div>
                    <span>Executado por smart contracts</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                      <Shield className="h-3 w-3 text-primary" />
                    </div>
                    <span>Processamento automático</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                      <Shield className="h-3 w-3 text-primary" />
                    </div>
                    <span>Sem intermediários</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                      <Shield className="h-3 w-3 text-primary" />
                    </div>
                    <span>Verificação via oracles</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
        
        <InsurancePositionsList />
      </main>
    </div>
  );
};

export default BlockchainInsurance;
