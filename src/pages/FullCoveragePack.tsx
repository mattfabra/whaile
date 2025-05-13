
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { Label } from "@/components/ui/label";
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
import { useFullCoverage } from "@/hooks/insurance/useFullCoverage";
import {
  ArrowLeft,
  Shield,
  Users,
  AlertCircle,
  Check,
  X,
  CreditCard,
  Plane,
  Lock,
  Building,
  KeyRound,
  Package
} from "lucide-react";

const FullCoveragePack = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [showConfirmation, setShowConfirmation] = useState(false);
  const { createFullCoveragePack, loading } = useFullCoverage();
  
  // Parse query parameters on mount
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const initialAmount = queryParams.get('amount') || '';
    setCoverageAmount(initialAmount);
  }, [location.search]);
  
  const [coverageAmount, setCoverageAmount] = useState("");

  const calculatePremiums = (amount: string) => {
    if (!amount || isNaN(Number(amount))) {
      return {
        blockchain: "0.00",
        p2p: "0.00",
        discount: "0.00",
        total: "0.00"
      };
    }
    
    const numAmount = Number(amount);
    const blockchainRate = 0.05; // 5%
    const p2pRate = 0.03; // 3%
    const discountPercent = 0.10; // 10% discount
    
    const blockchainPremium = numAmount * blockchainRate;
    const p2pPremium = numAmount * p2pRate;
    const combinedBeforeDiscount = blockchainPremium + p2pPremium;
    const discountAmount = combinedBeforeDiscount * discountPercent;
    const finalTotal = combinedBeforeDiscount - discountAmount;
    
    return {
      blockchain: blockchainPremium.toFixed(2),
      p2p: p2pPremium.toFixed(2),
      discount: discountAmount.toFixed(2),
      total: finalTotal.toFixed(2)
    };
  };

  const handleBuyPackage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!coverageAmount || Number(coverageAmount) <= 0) {
      toast({
        title: "Valor inválido",
        description: "Por favor, insira um valor de cobertura válido",
        variant: "destructive",
      });
      return;
    }
    
    setShowConfirmation(true);
  };

  const confirmPurchase = async () => {
    if (!coverageAmount || Number(coverageAmount) <= 0) return;
    
    try {
      const amount = Number(coverageAmount);
      const position = await createFullCoveragePack(amount);
      
      if (position) {
        toast({
          title: "Sucesso!",
          description: `Seu Full Coverage Pack foi ativado com cobertura de $${coverageAmount}`,
        });
        
        setTimeout(() => {
          navigate("/insurance-dashboard");
        }, 1000);
      }
      
      setShowConfirmation(false);
    } catch (error) {
      console.error("Erro ao criar Full Pack:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao processar sua solicitação",
        variant: "destructive"
      });
    }
  };

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };

  const premiums = calculatePremiums(coverageAmount);

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="grid gap-6">
        <Card className="overflow-hidden border-0 shadow-md">
          <div className="bg-gradient-to-r from-amber-500/20 to-amber-500/5 p-6 border-b">
            <div className="flex items-center gap-3">
              <Package className="h-8 w-8 text-amber-500" />
              <h1 className="text-3xl font-bold">Full Coverage Pack</h1>
            </div>
            <p className="mt-2 text-muted-foreground">
              Proteção Completa para Seus Ativos Digitais
            </p>
          </div>
          
          <CardContent className="p-6">
            <div className="rounded-lg bg-muted/50 p-4 mb-6">
              <p className="text-center text-sm">
                Este plano cobre todos os riscos possíveis para seus ativos digitais, combinando proteção contra falhas de exchanges, smart contracts, perdas de chaves privadas e muito mais.
              </p>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <Label htmlFor="coverage-amount" className="text-base font-medium">
                  Valor de Cobertura (USD)
                </Label>
                <Input
                  id="coverage-amount"
                  type="number"
                  placeholder="Ex: 10000"
                  value={coverageAmount}
                  onChange={(e) => setCoverageAmount(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Insira o valor total em USD que você deseja proteger
                </p>
              </div>

              {coverageAmount && Number(coverageAmount) > 0 && (
                <Card className="p-4 bg-muted/30 border border-border">
                  <h3 className="font-medium mb-3">Resumo de Custos</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <div className="flex items-center">
                        <Shield className="h-4 w-4 text-primary mr-2" />
                        <span className="text-sm">Blockchain Insurance (5%)</span>
                      </div>
                      <span>${premiums.blockchain}</span>
                    </div>
                    <div className="flex justify-between">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 text-indigo-500 mr-2" />
                        <span className="text-sm">P2P Insurance (3%)</span>
                      </div>
                      <span>${premiums.p2p}</span>
                    </div>
                    <div className="flex justify-between text-success font-medium">
                      <span>Desconto Full Pack (10%)</span>
                      <span>-${premiums.discount}</span>
                    </div>
                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between font-semibold">
                        <span>Total</span>
                        <span>${premiums.total}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              )}
            </div>

            <div className="mt-8">
              <h3 className="font-medium mb-4">Comparativo de Coberturas</h3>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-1/3">Tipo de Cobertura</TableHead>
                      <TableHead className="text-center">Blockchain</TableHead>
                      <TableHead className="text-center">P2P</TableHead>
                      <TableHead className="text-center bg-amber-500/10">Full Pack</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-blue-500" />
                        <span>Smart Contracts</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center bg-amber-500/10">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="flex items-center gap-2">
                        <Plane className="h-4 w-4 text-blue-500" />
                        <span>Atrasos de Voo</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center">
                        <X className="h-4 w-4 text-gray-300 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center bg-amber-500/10">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="flex items-center gap-2">
                        <Building className="h-4 w-4 text-indigo-500" />
                        <span>Insolvências de Exchanges</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center bg-amber-500/10">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-indigo-500" />
                        <span>Perda de Chaves Privadas</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <X className="h-4 w-4 text-gray-300 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center bg-amber-500/10">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-indigo-500" />
                        <span>Riscos de Trading</span>
                      </TableCell>
                      <TableCell className="text-center">
                        <X className="h-4 w-4 text-gray-300 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                      <TableCell className="text-center bg-amber-500/10">
                        <Check className="h-4 w-4 text-green-500 mx-auto" />
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="bg-muted p-4 rounded-lg mt-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <p className="text-sm text-muted-foreground">
                  O Full Coverage Pack utiliza contratos inteligentes para processar reembolsos automaticamente. Todos os pedidos são analisados em até 24 horas, com pagamentos processados em até 48 horas após aprovação.
                </p>
              </div>
            </div>

            <Button
              onClick={handleBuyPackage}
              className="w-full mt-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white"
              size="lg"
              disabled={!coverageAmount || Number(coverageAmount) <= 0 || loading}
            >
              <Package className="mr-2 h-5 w-5" />
              Ativar Full Coverage Pack
            </Button>
          </CardContent>
        </Card>
      </main>

      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Ativação de Seguro</DialogTitle>
            <DialogDescription>
              Verifique os detalhes antes de confirmar sua compra.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted p-4 rounded-lg space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Cobertura:</span>
                <span className="font-medium">${coverageAmount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Blockchain Premium:</span>
                <span>${premiums.blockchain}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">P2P Premium:</span>
                <span>${premiums.p2p}</span>
              </div>
              <div className="flex justify-between text-green-600">
                <span>Desconto:</span>
                <span>-${premiums.discount}</span>
              </div>
              <div className="border-t pt-2 mt-1">
                <div className="flex justify-between font-medium">
                  <span>Total a pagar:</span>
                  <span>${premiums.total}</span>
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-2">
              Ao confirmar, você concorda com os termos do Full Coverage Pack:
            </p>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
              <li>A cobertura é ativada imediatamente após a confirmação</li>
              <li>O período inicial de seguro é de 30 dias</li>
              <li>O pacote pode ser cancelado a qualquer momento, com reembolso proporcional</li>
            </ul>
          </div>
          <DialogFooter className="flex sm:justify-between gap-3">
            <Button
              variant="outline"
              onClick={() => setShowConfirmation(false)}
            >
              Cancelar
            </Button>
            <Button 
              onClick={confirmPurchase}
              disabled={loading}
            >
              {loading ? "Processando..." : "Confirmar Compra"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FullCoveragePack;
