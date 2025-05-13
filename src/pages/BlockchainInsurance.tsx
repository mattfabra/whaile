
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, Check, ArrowLeft, AlertCircle, FileText, 
  Plane, Package, Building, Code, Ticket } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { useBlockchainInsurance } from "@/hooks/insurance/useBlockchainInsurance";

type InsuranceType = 
  | "smart-contract" 
  | "flight" 
  | "event" 
  | "delivery" 
  | "exchange";

interface InsuranceTypeOption {
  id: InsuranceType;
  name: string;
  icon: React.ReactNode;
  description: string;
}

const insuranceTypes: InsuranceTypeOption[] = [
  {
    id: "smart-contract",
    name: "Falhas de Smart Contracts",
    icon: <Code className="h-5 w-5" />,
    description: "Proteção contra vulnerabilidades e exploits em smart contracts"
  },
  {
    id: "flight",
    name: "Atrasos de Voo",
    icon: <Plane className="h-5 w-5" />,
    description: "Compensação para atrasos e cancelamentos de voo"
  },
  {
    id: "event",
    name: "Cancelamento de Eventos",
    icon: <Ticket className="h-5 w-5" />,
    description: "Proteção contra cancelamentos de eventos"
  },
  {
    id: "delivery",
    name: "Problemas em Entregas",
    icon: <Package className="h-5 w-5" />,
    description: "Proteção para pacotes e mercadorias não entregues"
  },
  {
    id: "exchange",
    name: "Insolvência de Exchanges",
    icon: <Building className="h-5 w-5" />,
    description: "Proteção contra insolvência de exchanges"
  }
];

const BlockchainInsurance = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedType, setSelectedType] = useState<InsuranceType | "">("");
  const [coverage, setCoverage] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [policyDetails, setPolicyDetails] = useState<{
    service: string;
    coverage: string;
    premium: string;
    oracleFee: string;
    networkFee: string;
    total: string;
    id: string;
    icon: React.ReactNode;
    startDate: string;
    expirationDate: string;
    walletAddress: string;
  } | null>(null);
  const { toast } = useToast();
  const { createBlockchainInsurance, loading } = useBlockchainInsurance();
  
  // Parse query parameters on mount
  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const amount = queryParams.get('amount');
    if (amount) {
      setCoverage(amount);
    }
  }, [location.search]);

  const calculatePremium = (coverageAmount: string, type: InsuranceType | "") => {
    if (!coverageAmount || isNaN(Number(coverageAmount)) || !type) {
      return { 
        premium: "0.00", 
        oracleFee: "5.00", 
        networkFee: "2.50", 
        total: "0.00" 
      };
    }
    
    const amount = Number(coverageAmount);
    const premium = amount * 0.05; // Base premium is 5%
    const oracleFee = 5; // Fixed $5 oracle fee
    const networkFee = 2.5; // Fixed $2.50 network fee
    const total = premium + oracleFee + networkFee;
    
    return {
      premium: premium.toFixed(2),
      oracleFee: oracleFee.toFixed(2),
      networkFee: networkFee.toFixed(2),
      total: total.toFixed(2)
    };
  };

  const handlePurchase = () => {
    if (!selectedType || !coverage || Number(coverage) <= 0) {
      toast({
        title: "Erro",
        description: "Por favor, selecione um tipo de proteção e insira um valor de cobertura válido",
        variant: "destructive"
      });
      return;
    }

    const { premium, oracleFee, networkFee, total } = calculatePremium(coverage, selectedType);
    const policyId = `POL-${selectedType.substring(0, 3).toUpperCase()}-${Math.floor(Math.random() * 10000)}-${Date.now().toString().slice(-4)}`;
    
    // Get the selected type details
    const selectedTypeDetails = insuranceTypes.find(type => type.id === selectedType);
    if (!selectedTypeDetails) return;
    
    // Mock wallet address
    const walletAddress = "0x" + [...Array(40)].map(() => Math.floor(Math.random() * 16).toString(16)).join("");
    
    // Create start and expiration dates
    const startDate = new Date();
    const expirationDate = new Date(startDate);
    expirationDate.setMonth(expirationDate.getMonth() + 6); // 6 months coverage
    
    setPolicyDetails({
      service: selectedTypeDetails.name,
      coverage,
      premium,
      oracleFee,
      networkFee,
      total,
      id: policyId,
      icon: selectedTypeDetails.icon,
      startDate: startDate.toLocaleDateString(),
      expirationDate: expirationDate.toLocaleDateString(),
      walletAddress: walletAddress.substring(0, 6) + "..." + walletAddress.substring(walletAddress.length - 4)
    });
    
    setShowConfirmation(true);
  };

  const confirmPurchase = async () => {
    if (!selectedType || !coverage || !policyDetails) return;
    
    try {
      const coverageAmount = Number(coverage);
      const newPosition = await createBlockchainInsurance(coverageAmount, selectedType);
      
      if (newPosition) {
        toast({
          title: "Apólice Adquirida",
          description: `Seu NFT de seguro foi gerado com ID: ${newPosition.id}`
        });
      }
      
      setShowConfirmation(false);
      setSelectedType("");
      setCoverage("");
    } catch (error) {
      console.error("Erro ao adquirir seguro:", error);
      toast({
        title: "Erro",
        description: "Ocorreu um erro ao processar sua solicitação",
        variant: "destructive"
      });
    }
  };

  const { premium, oracleFee, networkFee, total } = calculatePremium(coverage, selectedType);
  
  // Form is valid only when both type and coverage amount are provided
  const isFormValid = selectedType !== "" && coverage !== "" && Number(coverage) > 0;

  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="space-y-6">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold">Blockchain Insurance</h1>
            </div>

            <p className="text-muted-foreground mb-6">
              Proteja seus ativos digitais com nossa solução de seguro descentralizada alimentada por smart contracts e oracles.
              Receba pagamentos instantâneos e automatizados quando eventos cobertos ocorrerem, verificados por redes de oracles confiáveis.
            </p>

            <Card className="p-6 mb-8">
              <h3 className="font-semibold mb-4">Obter Cobertura</h3>
              <div className="space-y-4">
                {/* Coverage Amount */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Valor que deseja proteger (USD)</label>
                  <Input 
                    type="number" 
                    placeholder="Digite o valor que deseja proteger"
                    value={coverage}
                    onChange={(e) => setCoverage(e.target.value)}
                  />
                </div>

                {/* Protection Type Selection */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tipo de Proteção</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
                    {insuranceTypes.map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setSelectedType(type.id)}
                        className={`p-3 rounded-lg border flex flex-col items-center gap-2 transition-colors ${
                          selectedType === type.id 
                            ? "border-primary bg-primary/10" 
                            : "border-input hover:bg-accent"
                        }`}
                      >
                        <div className={`p-2 rounded-full ${
                          selectedType === type.id ? "bg-primary/20" : "bg-muted"
                        }`}>
                          {type.icon}
                        </div>
                        <span className="text-xs font-medium text-center">{type.name}</span>
                      </button>
                    ))}
                  </div>
                  
                  {/* Description of selected type */}
                  {selectedType && (
                    <div className="mt-2 text-sm text-muted-foreground">
                      {insuranceTypes.find(t => t.id === selectedType)?.description}
                    </div>
                  )}
                </div>

                {/* Costs breakdown */}
                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Base Premium (5%)</span>
                    <span className="font-medium">${premium}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Oracle Fee (Fixo)</span>
                    <span className="font-medium">${oracleFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Network Fee (Fixo)</span>
                    <span className="font-medium">${networkFee}</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between">
                      <span className="font-medium">Total</span>
                      <span className="font-medium">${total}</span>
                    </div>
                  </div>
                </div>

                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handlePurchase}
                  disabled={!isFormValid || loading}
                >
                  {loading ? "Processando..." : "Purchase Insurance & Mint Policy NFT"}
                </Button>
              </div>
            </Card>

            <div className="grid gap-6 md:grid-cols-2 mb-8">
              <Card className="p-4">
                <h3 className="font-semibold mb-4">O que está Coberto</h3>
                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>Falhas e exploits em smart contracts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>Atrasos e cancelamentos de voo</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>Garantias de entrega</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>Proteção contra cancelamento de eventos</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-4">
                <h3 className="font-semibold mb-4">Como Funciona</h3>
                <ol className="space-y-2 list-decimal list-inside text-muted-foreground">
                  <li>Selecione seu tipo de cobertura e valor</li>
                  <li>O smart contract bloqueia o pagamento do prêmio</li>
                  <li>Receba sua apólice como um NFT</li>
                  <li>Os oracles monitoram eventos cobertos</li>
                  <li>Pagamento automático se as condições forem atendidas</li>
                </ol>
              </Card>
            </div>
          </Card>
        </div>
      </main>

      {/* Enhanced NFT Policy Confirmation Dialog */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirmar Compra de Seguro</DialogTitle>
            <DialogDescription>Revise os detalhes da sua apólice antes de confirmar</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {policyDetails && (
              <>
                <div className="relative bg-muted p-5 rounded-lg flex flex-col items-center justify-center">
                  <div className="absolute top-0 right-0 left-0 h-2 bg-primary rounded-t-lg"></div>
                  <div className="text-center">
                    <div className="p-3 rounded-full bg-primary/10 mx-auto mb-2">
                      {policyDetails.icon || <FileText className="h-12 w-12 text-primary/70" />}
                    </div>
                    <h3 className="text-lg font-bold mb-1">{policyDetails.service}</h3>
                    <p className="text-sm text-muted-foreground">ID: {policyDetails.id}</p>
                    <div className="mt-3 flex flex-col gap-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Valor Segurado:</span>
                        <span>${policyDetails.coverage}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Base Premium (5%):</span>
                        <span>${policyDetails.premium}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Oracle Fee:</span>
                        <span>${policyDetails.oracleFee}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Network Fee:</span>
                        <span>${policyDetails.networkFee}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>Total:</span>
                        <span>${policyDetails.total}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Data Início:</span>
                        <span>{policyDetails.startDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Data Expiração:</span>
                        <span>{policyDetails.expirationDate}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Endereço Segurado:</span>
                        <span className="font-mono text-xs">{policyDetails.walletAddress}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Ao confirmar esta compra, você concorda com os termos e condições da apólice de seguro. 
                  Seu pagamento será processado na blockchain e seu NFT de Apólice será cunhado para sua carteira.
                </p>
              </>
            )}
          </div>
          <DialogFooter className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setShowConfirmation(false)}>
              Cancelar
            </Button>
            <Button onClick={confirmPurchase} disabled={loading}>
              {loading ? "Processando..." : "Confirmar Compra"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BlockchainInsurance;
