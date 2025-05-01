
import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { getAvailableLendingMarkets, getAvailableBorrowingMarkets } from "@/services/crypto/lendingService";
import { LendingMarketCard } from "./LendingMarketCard";
import { LendingDialogController } from "./LendingDialogController";

export function LendingMarkets() {
  const { lendingPositions, borrowingPositions } = useWallet();
  const [activeTab, setActiveTab] = useState<"all" | "stable" | "crypto">("all");
  
  const dialogController = LendingDialogController();
  
  // Get available lending markets
  const lendingMarkets = getAvailableLendingMarkets(lendingPositions, borrowingPositions);
  const borrowingMarkets = getAvailableBorrowingMarkets(lendingPositions, borrowingPositions);
  
  // Combine markets data
  const marketsData = lendingMarkets.map(market => {
    const borrowMarket = borrowingMarkets.find(b => b.asset === market.asset);
    return {
      ...market,
      apr: borrowMarket?.apr
    };
  });
  
  // Filter markets based on active tab
  const filteredMarkets = marketsData.filter(market => {
    if (activeTab === "all") return true;
    if (activeTab === "stable") return ["USDT", "USDC", "DAI"].includes(market.asset);
    if (activeTab === "crypto") return !["USDT", "USDC", "DAI"].includes(market.asset);
    return true;
  });
  
  return (
    <div className="space-y-4">
      <div className="flex space-x-1 p-1 bg-muted/40 rounded-lg mb-4">
        <button
          className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
            activeTab === "all" ? "bg-background shadow" : "hover:bg-background/50"
          }`}
          onClick={() => setActiveTab("all")}
        >
          Todos
        </button>
        <button
          className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
            activeTab === "stable" ? "bg-background shadow" : "hover:bg-background/50"
          }`}
          onClick={() => setActiveTab("stable")}
        >
          Stablecoins
        </button>
        <button
          className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
            activeTab === "crypto" ? "bg-background shadow" : "hover:bg-background/50"
          }`}
          onClick={() => setActiveTab("crypto")}
        >
          Crypto
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredMarkets.map((market) => (
          <LendingMarketCard
            key={market.asset}
            asset={market.asset}
            apy={market.apy}
            liquidity={market.liquidity}
            utilized={market.utilized}
            apr={market.apr}
            onLend={dialogController.openLendingDialog}
            onBorrow={dialogController.openBorrowingDialog}
          />
        ))}
      </div>
      
      {dialogController.dialogElements}
    </div>
  );
}
