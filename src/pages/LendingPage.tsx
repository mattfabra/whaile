
import { LendingPageHeader } from "./lending/LendingPageHeader";
import { LendingOverviewCards } from "./lending/LendingOverviewCards";
import { LendingPositionsSection } from "./lending/LendingPositionsSection";
import { BorrowingPositionsSection } from "./lending/BorrowingPositionsSection";
import { useWallet } from "@/contexts/WalletContext";
import { useMemo } from "react";

const LendingPage = () => {
  const { lendingPositions, borrowingPositions } = useWallet();
  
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
