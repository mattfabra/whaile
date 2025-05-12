
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Users, Package, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Check, X, CreditCard, Plane, Lock, Building, KeyRound } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

export const InsuranceOptions = () => {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [activeProduct, setActiveProduct] = useState<string>("blockchain");
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  
  // Estado para os valores do P2P Insurance
  const [p2pContribution, setP2pContribution] = useState<string>("");
  const [p2pAsset, setP2pAsset] = useState<string>("USDC");
  
  // Função para calcular prêmios de seguro com base no valor inserido
  const calculatePremium = (amount: string) => {
    if (!amount || isNaN(Number(amount))) return { 
      blockchain: "0.00", 
      p2p: "0.00", 
      total: "0.00", 
      discount: "0.00",
      basePremium: "0.00",
      oracleFee: "0.00",
      networkFee: "0.00"
    };
    
    const numAmount = Number(amount);
    const blockchainRate = 0.05; // 5%
    const p2pRate = 0.03; // 3%
    const combinedRate = 0.072; // 7.2% (com desconto de 10% sobre a soma)
    
    const blockchainPremium = numAmount * blockchainRate;
    const p2pPremium = numAmount * p2pRate;
    const combinedBeforeDiscount = blockchainPremium + p2pPremium;
    const discount = combinedBeforeDiscount * 0.1; // 10% de desconto
    const combinedPremium = combinedBeforeDiscount - discount;
    
    // Detalhes do Blockchain Insurance
    const basePremium = numAmount * 0.05; // 5%
    const oracleFee = numAmount * 0.005; // 0.5%
    const networkFee = numAmount * 0.0025; // 0.25%
    const blockchainTotal = basePremium + oracleFee + networkFee;
    
    return {
      blockchain: blockchainPremium.toFixed(2),
      p2p: p2pPremium.toFixed(2),
      total: combinedPremium.toFixed(2),
      discount: discount.toFixed(2),
      basePremium: basePremium.toFixed(2),
      oracleFee: oracleFee.toFixed(2),
      networkFee: networkFee.toFixed(2),
      blockchainTotal: blockchainTotal.toFixed(2)
    };
  };

  // Função para calcular valores do P2P Insurance
  const calculateP2PValues = (amount: string) => {
    if (!amount || isNaN(Number(amount))) return {
      apy: "8.5",
      poolShare: "0.00",
      yearlyYield: "0.00",
      serviceFee: "0.00"
    };
    
    const numAmount = Number(amount);
    const apy = 8.5; // 8.5% fixo
    const poolShare = 0.05; // Exemplo: 5% do pool total
    const yearlyYield = numAmount * (apy / 100);
    const serviceFee = numAmount * 0.01; // 1% de taxa de serviço
    
    return {
      apy: apy.toFixed(1),
      poolShare: poolShare.toFixed(2),
      yearlyYield: yearlyYield.toFixed(2),
      serviceFee: serviceFee.toFixed(2)
    };
  };
  
  // Função para formatar valores monetários
  const formatCurrency = (value: string | number) => {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return '$0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numValue);
  };

  // Funções para controlar os dialogs de confirmação
  const handlePurchaseInsurance = () => {
    setSelectedProduct("blockchain");
    setShowConfirmation(true);
  };
  
  const handleJoinPool = () => {
    setSelectedProduct("p2p");
    setShowConfirmation(true);
  };
  
  const handleActivateFullPack = () => {
    setSelectedProduct("full");
    setShowConfirmation(true);
  };
  
  const handleConfirmPurchase = () => {
    toast({
      title: "Seguro contratado com sucesso!",
      description: `Sua apólice de ${
        selectedProduct === "blockchain" ? "Blockchain Insurance" : 
        selectedProduct === "p2p" ? "P2P Insurance Pool" : 
        "Full Coverage Pack"
      } foi ativada.`,
    });
    setShowConfirmation(false);
  };
  
  const handleCancel = () => {
    setShowConfirmation(false);
  };
  
  // Calcular valores baseados nos inputs
  const premiums = calculatePremium(coverageAmount);
  const p2pValues = calculateP2PValues(p2pContribution);

  return (
    <>
      <Card className="p-6 bg-background border border-border mb-6">
        <div className="space-y-4">
          <div>
            <Label htmlFor="coverage-amount" className="block mb-2">Simulação de Cobertura (USD)</Label>
            <Input
              id="coverage-amount"
              type="number"
              placeholder="Digite o valor que deseja proteger (USD)"
              value={coverageAmount}
              onChange={(e) => setCoverageAmount(e.target.value)}
              className="mb-2"
            />
          </div>
          
          {coverageAmount && Number(coverageAmount) > 0 && (
            <div className="bg-muted p-4 rounded-md space-y-3">
              <h3 className="font-medium text-sm mb-2">Custos Estimados:</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary" />
                    <span>Blockchain Premium (5%)</span>
                  </div>
                  <span>{formatCurrency(premiums.blockchain)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-indigo-500" />
                    <span>P2P Premium (3%)</span>
                  </div>
                  <span>{formatCurrency(premiums.p2p)}</span>
                </div>
                <div className="flex justify-between items-center text-success">
                  <span>Economia em Full Coverage Pack</span>
                  <span>-{formatCurrency(premiums.discount)}</span>
                </div>
                <div className="border-t pt-2 mt-1">
                  <div className="flex justify-between font-medium">
                    <span>Full Coverage Pack</span>
                    <span>{formatCurrency(premiums.total)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>
      
      <Tabs defaultValue="blockchain" value={activeProduct} onValueChange={setActiveProduct} className="w-full">
        <TabsList className="grid grid-cols-3 mb-6">
          <TabsTrigger value="blockchain">Blockchain Insurance</TabsTrigger>
          <TabsTrigger value="p2p">P2P Insurance Pool</TabsTrigger>
          <TabsTrigger value="full">Full Coverage Pack</TabsTrigger>
        </TabsList>
        
        <TabsContent value="blockchain">
          <div className="space-y-6">
            <div className="bg-primary/10 p-4 rounded-md">
              <h3 className="flex items-center gap-2 font-semibold mb-2">
                <Shield className="h-5 w-5 text-primary" />
                Blockchain Insurance
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Proteção contra falhas de smart contracts, atrasos de voo, 
                cancelamentos de eventos e outros serviços verificáveis por oracle.
              </p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="blockchain-amount" className="block mb-2">Coverage Amount (USD)</Label>
                <Input
                  id="blockchain-amount"
                  type="number"
                  placeholder="Digite o valor que deseja proteger"
                  value={coverageAmount}
                  onChange={(e) => setCoverageAmount(e.target.value)}
                  className="mb-2"
                />
              </div>
              
              {coverageAmount && Number(coverageAmount) > 0 && (
                <Card className="p-4 bg-muted/30 border border-border">
                  <h3 className="font-medium mb-3">Detalhes do Custo</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm">Base Premium (5%)</span>
                      <span>{formatCurrency(premiums.basePremium)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Oracle Service Fee (0.5%)</span>
                      <span>{formatCurrency(premiums.oracleFee)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Network Fee (0.25%)</span>
                      <span>{formatCurrency(premiums.networkFee)}</span>
                    </div>
                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between font-semibold">
                        <span>Total</span>
                        <span>{formatCurrency(premiums.blockchainTotal)}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              )}
              
              <Button 
                className="w-full mt-4" 
                disabled={!coverageAmount || Number(coverageAmount) <= 0}
                onClick={handlePurchaseInsurance}
              >
                <Shield className="h-4 w-4 mr-2" />
                Purchase Insurance & Mint Policy NFT
              </Button>
            </div>
          </div>
        </TabsContent>
        
        <TabsContent value="p2p">
          <div className="space-y-6">
            <div className="bg-indigo-500/10 p-4 rounded-md">
              <h3 className="flex items-center gap-2 font-semibold mb-2">
                <Users className="h-5 w-5 text-indigo-500" />
                P2P Insurance Pool
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Contribua para um pool de seguros coletivo, ganhe rendimentos por fornecer liquidez 
                e proteja-se contra insolvência de exchanges, perda de chaves privadas e mais.
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-4">
                <div className="col-span-3">
                  <Label htmlFor="p2p-amount" className="block mb-2">Contribution Amount</Label>
                  <Input
                    id="p2p-amount"
                    type="number"
                    placeholder="Digite o valor que deseja contribuir"
                    value={p2pContribution}
                    onChange={(e) => setP2pContribution(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="p2p-asset" className="block mb-2">Asset</Label>
                  <select
                    id="p2p-asset"
                    value={p2pAsset}
                    onChange={(e) => setP2pAsset(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="USDC">USDC</option>
                    <option value="USDT">USDT</option>
                    <option value="DAI">DAI</option>
                  </select>
                </div>
              </div>
              
              {p2pContribution && Number(p2pContribution) > 0 && (
                <Card className="p-4 bg-muted/30 border border-border">
                  <h3 className="font-medium mb-3">Detalhes da Contribuição</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm">Estimated APY</span>
                      <span className="text-green-500">{p2pValues.apy}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Pool Share</span>
                      <span>{p2pValues.poolShare}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Estimated Yearly Yield</span>
                      <span className="text-green-500">{formatCurrency(p2pValues.yearlyYield)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Service Fee (1%)</span>
                      <span>{formatCurrency(p2pValues.serviceFee)}</span>
                    </div>
                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between font-semibold">
                        <span>Total Contribution</span>
                        <span>{formatCurrency(p2pContribution)}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              )}
              
              <Button 
                className="w-full mt-4" 
                disabled={!p2pContribution || Number(p2pContribution) <= 0}
                onClick={handleJoinPool}
              >
                <Users className="h-4 w-4 mr-2" />
                Join Insurance Pool
              </Button>
            </div>
          </div>
        </TabsContent>
        
        <TabsContent value="full">
          <div className="space-y-6">
            <div className="bg-amber-500/10 p-4 rounded-md">
              <h3 className="flex items-center gap-2 font-semibold mb-2">
                <Package className="h-5 w-5 text-amber-500" />
                Full Coverage Pack
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Proteção completa combinando os benefícios do Blockchain Insurance e P2P Insurance com um desconto exclusivo de 10%.
              </p>
            </div>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="full-coverage-amount" className="block mb-2">Valor de Cobertura (USD)</Label>
                <Input
                  id="full-coverage-amount"
                  type="number"
                  placeholder="Digite o valor total que deseja proteger"
                  value={coverageAmount}
                  onChange={(e) => setCoverageAmount(e.target.value)}
                  className="mb-2"
                />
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
                      <span>{formatCurrency(premiums.blockchain)}</span>
                    </div>
                    <div className="flex justify-between">
                      <div className="flex items-center">
                        <Users className="h-4 w-4 text-indigo-500 mr-2" />
                        <span className="text-sm">P2P Insurance (3%)</span>
                      </div>
                      <span>{formatCurrency(premiums.p2p)}</span>
                    </div>
                    <div className="flex justify-between text-success font-medium">
                      <span>Desconto Full Pack (10%)</span>
                      <span>-{formatCurrency(premiums.discount)}</span>
                    </div>
                    <div className="border-t pt-2 mt-2">
                      <div className="flex justify-between font-semibold">
                        <span>Total</span>
                        <span>{formatCurrency(premiums.total)}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              )}
              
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
                          <X className="h-4 w-4 text-gray-300 mx-auto" />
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
                          <CreditCard className="h-4 w-4 text-indigo-500" />
                          <span>Insolvências de Exchanges</span>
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
                          <Building className="h-4 w-4 text-indigo-500" />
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
              
              <Button 
                className="w-full mt-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white"
                disabled={!coverageAmount || Number(coverageAmount) <= 0}
                onClick={handleActivateFullPack}
              >
                <Package className="h-4 w-4 mr-2" />
                Ativar Full Coverage Pack
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
      
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Confirmar {
                selectedProduct === "blockchain" ? "Seguro Blockchain" : 
                selectedProduct === "p2p" ? "Entrada no Pool P2P" : 
                "Ativação do Full Coverage Pack"
              }
            </DialogTitle>
            <DialogDescription>
              Verifique os detalhes antes de confirmar sua compra.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="bg-muted p-4 rounded-lg space-y-2 mb-4">
              {selectedProduct === "blockchain" && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Cobertura:</span>
                    <span className="font-medium">{formatCurrency(coverageAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Base Premium:</span>
                    <span>{formatCurrency(premiums.basePremium)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Oracle Fee:</span>
                    <span>{formatCurrency(premiums.oracleFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Network Fee:</span>
                    <span>{formatCurrency(premiums.networkFee)}</span>
                  </div>
                  <div className="border-t pt-2 mt-1">
                    <div className="flex justify-between font-medium">
                      <span>Total a pagar:</span>
                      <span>{formatCurrency(premiums.blockchainTotal)}</span>
                    </div>
                  </div>
                </>
              )}
              
              {selectedProduct === "p2p" && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Contribuição:</span>
                    <span className="font-medium">{formatCurrency(p2pContribution)} {p2pAsset}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">APY Estimado:</span>
                    <span className="text-green-500">{p2pValues.apy}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Rendimento Anual Estimado:</span>
                    <span>{formatCurrency(p2pValues.yearlyYield)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Taxa de Serviço:</span>
                    <span>{formatCurrency(p2pValues.serviceFee)}</span>
                  </div>
                  <div className="border-t pt-2 mt-1">
                    <div className="flex justify-between font-medium">
                      <span>Total a contribuir:</span>
                      <span>{formatCurrency(p2pContribution)} {p2pAsset}</span>
                    </div>
                  </div>
                </>
              )}
              
              {selectedProduct === "full" && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Cobertura:</span>
                    <span className="font-medium">{formatCurrency(coverageAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Blockchain Premium:</span>
                    <span>{formatCurrency(premiums.blockchain)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">P2P Premium:</span>
                    <span>{formatCurrency(premiums.p2p)}</span>
                  </div>
                  <div className="flex justify-between text-success">
                    <span>Desconto:</span>
                    <span>-{formatCurrency(premiums.discount)}</span>
                  </div>
                  <div className="border-t pt-2 mt-1">
                    <div className="flex justify-between font-medium">
                      <span>Total a pagar:</span>
                      <span>{formatCurrency(premiums.total)}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
            
            <p className="text-sm text-muted-foreground mb-2">
              {selectedProduct === "blockchain" ? (
                "Ao confirmar, você receberá um NFT representando sua apólice de seguro."
              ) : selectedProduct === "p2p" ? (
                "Ao confirmar, você estará contribuindo para o pool de seguros P2P e poderá resgatar sua contribuição a qualquer momento."
              ) : (
                "Ao confirmar, você ativa sua cobertura completa contra todos os riscos listados."
              )}
            </p>
          </div>
          <DialogFooter className="flex sm:justify-between gap-3">
            <Button
              variant="outline"
              onClick={handleCancel}
            >
              Cancelar
            </Button>
            <Button onClick={handleConfirmPurchase}>
              Confirmar Compra
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
