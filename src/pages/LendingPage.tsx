
import { LendingPageHeader } from "./lending/LendingPageHeader";
import { LendingOverviewCards } from "./lending/LendingOverviewCards";
import { LendingPositionsSection } from "./lending/LendingPositionsSection";
import { BorrowingPositionsSection } from "./lending/BorrowingPositionsSection";
import { useWallet } from "@/contexts/WalletContext";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

const LendingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { lendingPositions, borrowingPositions } = useWallet();
  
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
