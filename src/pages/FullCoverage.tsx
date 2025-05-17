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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ShieldCheck, DollarSign, CheckCircle, XCircle, ArrowLeft } from "lucide-react";
import { useInsurance } from "@/hooks/useInsurance";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { Separator } from "@/components/ui/separator";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const FullCoverage = () => {
  const { createFullCoveragePolicy } = useInsurance();
  const navigate = useNavigate();
  
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  
  // Calculate premium breakdown
  const calculatePremium = () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount)) return { blockchain: 0, p2p: 0, discount: 0, total: 0 };
    
    const blockchainPremium = amount * 0.05; // 5%
    const p2pPremium = amount * 0.03; // 3%
    const subtotal = blockchainPremium + p2pPremium;
    const discount = subtotal * 0.1; // 10% discount
    const totalPremium = subtotal - discount;
    
    return {
      blockchain: blockchainPremium,
      p2p: p2pPremium,
      discount,
      total: totalPremium
    };
  };
  
  const premiumDetails = calculatePremium();
  
  const handleActivate = async () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    setIsLoading(true);
    try {
      const policy = await createFullCoveragePolicy(amount);
      if (policy) {
        setCoverageAmount("");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-3xl py-6 space-y-6">
        <div className="flex items-center">
          <Dialog>
            <DialogTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="mr-2"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Voltar
              </Button>
            </DialogTrigger>
            <InsuranceOptions />
          </Dialog>
          <h1 className="text-2xl font-bold">Full Coverage Pack</h1>
        </div>
        <p className="text-muted-foreground">
          Proteção completa e unificada, combinando Blockchain + P2P com desconto.
        </p>
        
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5" />
                  Full Coverage Pack
                </CardTitle>
                <CardDescription>
                  Obtenha proteção completa contra todos os tipos de riscos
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
                
                <Separator className="my-4" />
                
                <div className="bg-muted/30 p-4 rounded-lg space-y-3">
                  <h3 className="font-medium">Prêmio Calculado</h3>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Blockchain Insurance (5%)</span>
                      <span>${premiumDetails.blockchain.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>P2P Insurance (3%)</span>
                      <span>${premiumDetails.p2p.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-green-500 font-medium">
                      <span>Desconto Full Pack (-10%)</span>
                      <span>-${premiumDetails.discount.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-medium">
                      <span>Total a pagar</span>
                      <span>${premiumDetails.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tipo de Risco</TableHead>
                        <TableHead className="w-[100px] text-center">Blockchain</TableHead>
                        <TableHead className="w-[100px] text-center">P2P</TableHead>
                        <TableHead className="w-[100px] text-center">Full Coverage</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell>Smart Contracts</TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <XCircle className="h-4 w-4 text-red-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Atrasos de Voo</TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <XCircle className="h-4 w-4 text-red-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Insolvência de Exchanges</TableCell>
                        <TableCell className="text-center">
                          <XCircle className="h-4 w-4 text-red-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Perda de Chaves Privadas</TableCell>
                        <TableCell className="text-center">
                          <XCircle className="h-4 w-4 text-red-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell>Riscos de Trading</TableCell>
                        <TableCell className="text-center">
                          <XCircle className="h-4 w-4 text-red-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                        <TableCell className="text-center">
                          <CheckCircle className="h-4 w-4 text-green-500 mx-auto" />
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  className="w-full" 
                  onClick={handleActivate}
                  disabled={isLoading || !coverageAmount || parseFloat(coverageAmount) <= 0}
                >
                  {isLoading ? (
                    <>Processando...</>
                  ) : (
                    <>
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      Ativar Full Coverage Pack
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </div>
          
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Como funciona o Full Coverage?</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                <p className="mb-4">
                  O Full Pack usa contratos inteligentes para processar reembolsos automáticos. Análise em até 24h e pagamento em até 48h após aprovação.
                </p>
                
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                      <ShieldCheck className="h-3 w-3 text-primary" />
                    </div>
                    <span>Cobertura contra todos os tipos de riscos</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                      <ShieldCheck className="h-3 w-3 text-primary" />
                    </div>
                    <span>Economia de 10% em relação aos planos separados</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                      <ShieldCheck className="h-3 w-3 text-primary" />
                    </div>
                    <span>Análise rápida de sinistros</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="rounded-full bg-primary/10 p-1 mt-0.5">
                      <ShieldCheck className="h-3 w-3 text-primary" />
                    </div>
                    <span>Pagamento garantido por smart contracts</span>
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

export default FullCoverage;
