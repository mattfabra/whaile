
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Check, ArrowLeft, AlertCircle, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { 
  Package, 
  Plane, 
  Ticket, 
  Building, 
  Code 
} from "lucide-react";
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
  premiumRate: number;
  oracleRate: number;
  networkRate: number;
}

const insuranceTypes: InsuranceTypeOption[] = [
  {
    id: "smart-contract",
    name: "Proteção Smart Contract",
    icon: <Code className="h-5 w-5" />,
    description: "Proteção contra vulnerabilidades e exploits em smart contracts",
    premiumRate: 0.08,
    oracleRate: 0.008,
    networkRate: 0.004
  },
  {
    id: "flight",
    name: "Seguro de Voo",
    icon: <Plane className="h-5 w-5" />,
    description: "Compensação para atrasos e cancelamentos de voo",
    premiumRate: 0.04,
    oracleRate: 0.006,
    networkRate: 0.002
  },
  {
    id: "event",
    name: "Seguro de Eventos",
    icon: <Ticket className="h-5 w-5" />,
    description: "Proteção contra cancelamentos de eventos",
    premiumRate: 0.05,
    oracleRate: 0.005,
    networkRate: 0.0025
  },
  {
    id: "delivery",
    name: "Seguro de Entrega",
    icon: <Package className="h-5 w-5" />,
    description: "Proteção para pacotes e mercadorias não entregues",
    premiumRate: 0.03,
    oracleRate: 0.004,
    networkRate: 0.0015
  },
  {
    id: "exchange",
    name: "Seguro de Exchange",
    icon: <Building className="h-5 w-5" />,
    description: "Proteção contra insolvência de exchanges",
    premiumRate: 0.06,
    oracleRate: 0.007,
    networkRate: 0.003
  }
];

const BlockchainInsurance = () => {
  const navigate = useNavigate();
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

  const calculatePremium = (coverageAmount: string, type: InsuranceType | "") => {
    if (!coverageAmount || isNaN(Number(coverageAmount)) || !type) {
      return { 
        premium: "0.00", 
        oracleFee: "0.00", 
        networkFee: "0.00", 
        total: "0.00" 
      };
    }
    
    const amount = Number(coverageAmount);
    
    // Find the selected type and its rates
    const selectedInsuranceType = insuranceTypes.find(t => t.id === type);
    if (!selectedInsuranceType) {
      return { 
        premium: "0.00", 
        oracleFee: "0.00", 
        networkFee: "0.00", 
        total: "0.00" 
      };
    }
    
    const premium = amount * selectedInsuranceType.premiumRate;
    const oracleFee = amount * selectedInsuranceType.oracleRate;
    const networkFee = amount * selectedInsuranceType.networkRate;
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
      startDate: startDate.toLocaleDateString("pt-BR"),
      expirationDate: expirationDate.toLocaleDateString("pt-BR"),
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

            <div className="grid gap-6 md:grid-cols-2 mb-8">
              <Card className="p-4">
                <h3 className="font-semibold mb-4">O que está Coberto</h3>
                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Falhas e exploits em smart contracts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Atrasos e cancelamentos de voo</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Garantias de entrega</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Proteção contra cancelamento de eventos</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-4">
                <h3 className="font-semibold mb-4">Principais Recursos</h3>
                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Verificação automática alimentada por oracles</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Pagamentos instantâneos via smart contracts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Certificado de apólice NFT</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Feeds de dados de oracle em tempo real</span>
                  </li>
                </ul>
              </Card>
            </div>

            <Card className="p-6 mb-8">
              <h3 className="font-semibold mb-4">Obter Cobertura</h3>
              <div className="space-y-4">
                {/* Protection Type Selection */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Selecione o Tipo de Proteção</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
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

                {/* Coverage amount */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Valor de Cobertura (USD)</label>
                  <Input 
                    type="number" 
                    placeholder="Digite o valor de cobertura"
                    value={coverage}
                    onChange={(e) => setCoverage(e.target.value)}
                    disabled={!selectedType}
                  />
                  {!selectedType && (
                    <p className="text-xs text-amber-600">Selecione um tipo de proteção primeiro</p>
                  )}
                </div>

                {/* Costs breakdown */}
                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Base Premium</span>
                    <span className="font-medium">${premium}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Oracle Service Fee</span>
                    <span className="font-medium">${oracleFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Network Fee</span>
                    <span className="font-medium">${networkFee}</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between">
                      <span className="font-medium">Total</span>
                      <span className="font-medium">${total}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <AlertCircle className="h-4 w-4" />
                  <span>O prêmio é bloqueado em um smart contract e liberado automaticamente após verificação do sinistro pelos oracles</span>
                </div>

                <Button 
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground text-[13px] sm:text-sm" 
                  size="lg"
                  onClick={handlePurchase}
                  disabled={!isFormValid || loading}
                >
                  {loading ? "Processando..." : "Purchase Insurance & Mint Policy NFT"}
                </Button>
              </div>
            </Card>

            <div className="bg-muted p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Como Funciona</h3>
              <ol className="space-y-2 list-decimal list-inside text-muted-foreground">
                <li>Selecione seu tipo de cobertura e valor</li>
                <li>O smart contract bloqueia o pagamento do prêmio</li>
                <li>Receba sua apólice como um NFT</li>
                <li>Os oracles monitoram eventos cobertos</li>
                <li>Pagamento automático se as condições forem atendidas</li>
              </ol>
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
                        <span className="text-muted-foreground">Tipo de Proteção:</span>
                        <span>{policyDetails.service}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Valor Segurado:</span>
                        <span>${policyDetails.coverage}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Base Premium:</span>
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
