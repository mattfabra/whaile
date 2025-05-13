
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { ArrowLeft, Package } from "lucide-react";
import { useFullCoverage } from "@/hooks/insurance/useFullCoverage";

// Import our new components
import { CoverageAmountInput } from "@/components/insurance/fullCoverage/CoverageAmountInput";
import { CostSummary } from "@/components/insurance/fullCoverage/CostSummary";
import { CoverageComparisonTable } from "@/components/insurance/fullCoverage/CoverageComparisonTable";
import { ConfirmationDialog } from "@/components/insurance/fullCoverage/ConfirmationDialog";
import { InfoAlert } from "@/components/insurance/fullCoverage/InfoAlert";
import { FullCoverageHeader } from "@/components/insurance/fullCoverage/FullCoverageHeader";
import { calculatePremiums } from "@/components/insurance/fullCoverage/utils";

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

  const premiums = calculatePremiums(coverageAmount);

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
          <FullCoverageHeader />
          
          <CardContent className="p-6">
            <div className="rounded-lg bg-muted/50 p-4 mb-6">
              <p className="text-center text-sm">
                Este plano cobre todos os riscos possíveis para seus ativos digitais, combinando proteção contra falhas de exchanges, smart contracts, perdas de chaves privadas e muito mais.
              </p>
            </div>

            <div className="space-y-6">
              <CoverageAmountInput 
                coverageAmount={coverageAmount}
                setCoverageAmount={setCoverageAmount}
              />

              {coverageAmount && Number(coverageAmount) > 0 && (
                <CostSummary premiums={premiums} />
              )}
            </div>

            <div className="mt-8">
              <CoverageComparisonTable />
            </div>

            <InfoAlert />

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

      <ConfirmationDialog
        showConfirmation={showConfirmation}
        setShowConfirmation={setShowConfirmation}
        coverageAmount={coverageAmount}
        premiums={premiums}
        loading={loading}
        confirmPurchase={confirmPurchase}
      />
    </div>
  );
};

export default FullCoveragePack;
