
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Shield, ArrowLeft } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useBlockchainInsurance } from "@/hooks/insurance/useBlockchainInsurance";
import { InsuranceType, PolicyDetails } from "@/components/insurance/blockchain/types";
import { InsuranceTypeSelector, insuranceTypes } from "@/components/insurance/blockchain/InsuranceTypeSelector";
import { CoverageForm } from "@/components/insurance/blockchain/CoverageForm";
import { InsuranceInfoCards } from "@/components/insurance/blockchain/InsuranceInfoCards";
import { PolicyConfirmationDialog } from "@/components/insurance/blockchain/PolicyConfirmationDialog";
import { calculatePremium } from "@/components/insurance/blockchain/utils";

const BlockchainInsurance = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [selectedType, setSelectedType] = useState<InsuranceType | "">("");
  const [coverage, setCoverage] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [policyDetails, setPolicyDetails] = useState<PolicyDetails | null>(null);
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

  const premiumDetails = calculatePremium(coverage, selectedType);
  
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
                <CoverageForm 
                  coverage={coverage}
                  onCoverageChange={setCoverage}
                  premiumDetails={premiumDetails}
                />

                {/* Protection Type Selection */}
                <InsuranceTypeSelector 
                  selectedType={selectedType} 
                  onTypeSelect={setSelectedType} 
                />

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

            <InsuranceInfoCards />
          </Card>
        </div>
      </main>

      {/* Policy Confirmation Dialog */}
      <PolicyConfirmationDialog 
        open={showConfirmation}
        onOpenChange={setShowConfirmation}
        policyDetails={policyDetails}
        onConfirm={confirmPurchase}
        loading={loading}
      />
    </div>
  );
};

export default BlockchainInsurance;
