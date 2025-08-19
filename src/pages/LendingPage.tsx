
import { LendingPageHeader } from "./lending/LendingPageHeader";
import { LendingOverviewCards } from "./lending/LendingOverviewCards";
import { LendingPositionsSection } from "./lending/LendingPositionsSection";
import { BorrowingPositionsSection } from "./lending/BorrowingPositionsSection";

const LendingPage = () => {
  // Mock data to replace what was coming from useInsurance
  const mockData = {
    totals: {
      totalLent: 5000,
      totalBorrowed: 2500
    },
    lendingPositions: [
      {
        id: "lend-1",
        asset: "USDC",
        amount: 3000,
        apy: 5.2,
        interest: 156,
        startDate: new Date().toISOString()
      },
      {
        id: "lend-2",
        asset: "ETH",
        amount: 2,
        apy: 3.8,
        interest: 0.076,
        startDate: new Date().toISOString()
      }
    ],
    borrowingPositions: [
      {
        id: "borr-1",
        asset: "USDT",
        amount: 2500,
        apr: 7.5,
        interest: 187.5,
        collateral: { asset: "ETH", amount: 3 }
      }
    ]
  };
  
  const { totals, lendingPositions, borrowingPositions } = mockData;
  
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
