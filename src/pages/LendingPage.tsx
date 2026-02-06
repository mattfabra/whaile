import { LendingPageHeader } from "./lending/LendingPageHeader";
import { LendingOverviewCards } from "./lending/LendingOverviewCards";
import { LendingPositionsSection } from "./lending/LendingPositionsSection";
import { BorrowingPositionsSection } from "./lending/BorrowingPositionsSection";
import { useOnchainLending } from "@/hooks/useOnchainLending";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, AlertTriangle, Loader2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Card } from "@/components/ui/card";

const LendingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { lendingPositions, borrowingPositions, isLoading, contractDeployed } = useOnchainLending();
  
  const handleBack = () => {
    if (searchParams.get('from') === 'cryptomarket') {
      navigate('/?openCryptoMarket=true');
    } else {
      navigate(-1);
    }
  };
  
  // Calculate totals from real data
  const totals = useMemo(() => {
    const totalLent = lendingPositions.reduce((sum, pos) => sum + pos.amount, 0);
    const totalBorrowed = borrowingPositions.reduce((sum, pos) => sum + pos.amount, 0);
    
    return {
      totalLent,
      totalBorrowed
    };
  }, [lendingPositions, borrowingPositions]);

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Show "not deployed" state when contract isn't available
  if (!contractDeployed) {
    return (
      <div className="min-h-screen overflow-y-auto pb-20">
        <div className="container mx-auto p-4">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
          </div>
          
          <LendingPageHeader />
          
          <Card className="p-8 text-center mt-8">
            <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-bold mb-2">Lending em Preparação</h3>
            <p className="text-muted-foreground mb-4">
              O contrato de lending será deployado em breve na rede Sepolia.
              Por enquanto, você pode usar o Staking para ganhar rewards.
            </p>
            <Button onClick={() => navigate('/earn?tab=staking')}>
              Ir para Staking
            </Button>
          </Card>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen overflow-y-auto pb-20">
      <div className="container mx-auto p-4">
        <div className="flex items-center gap-4 mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
        </div>
        
        <LendingPageHeader />
        
        <LendingOverviewCards
          totalLent={totals.totalLent}
          totalBorrowed={totals.totalBorrowed}
          lendingPositionsCount={lendingPositions.length}
          borrowingPositionsCount={borrowingPositions.length}
        />
        
        <div className="space-y-8">
          <LendingPositionsSection lendingPositions={lendingPositions} />
          <BorrowingPositionsSection borrowingPositions={borrowingPositions} />
        </div>
      </div>
    </div>
  );
};

export default LendingPage;
