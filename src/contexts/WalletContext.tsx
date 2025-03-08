
import { createContext, useContext } from "react";
import { useAssetOperations } from "./wallet/useAssetOperations";
import { useStakingOperations } from "./wallet/useStakingOperations";
import { useLendingOperations } from "./wallet/useLendingOperations";
import { useBorrowingOperations } from "./wallet/useBorrowingOperations";
import { useInterestAccrual } from "./wallet/useInterestAccrual";
import { initialAssets, initialBalance, initialStakingPositions, initialLendingPositions, initialBorrowingPositions } from "./wallet/initialState";
import { WalletContextType } from "@/types/wallet";

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const assetOps = useAssetOperations(initialAssets, initialBalance);
  const stakingOps = useStakingOperations(initialStakingPositions, assetOps.assets, assetOps.setAssets);
  const lendingOps = useLendingOperations(initialLendingPositions, assetOps.assets, assetOps.setAssets);
  const borrowingOps = useBorrowingOperations(initialBorrowingPositions, assetOps.assets, assetOps.setAssets);
  
  useInterestAccrual(stakingOps.setStakingPositions, lendingOps.setLendingPositions, borrowingOps.setBorrowingPositions);
  
  const value = {
    balance: assetOps.balance,
    assets: assetOps.assets,
    stakingPositions: stakingOps.stakingPositions,
    lendingPositions: lendingOps.lendingPositions,
    borrowingPositions: borrowingOps.borrowingPositions,
    setAssets: assetOps.setAssets,
    setBalance: assetOps.setBalance,
    addFunds: assetOps.addFunds,
    buyAsset: assetOps.buyAsset,
    sellAsset: assetOps.sellAsset,
    setStakingPositions: stakingOps.setStakingPositions,
    createStakingPosition: stakingOps.createStakingPosition,
    withdrawStaking: stakingOps.withdrawStaking,
    setLendingPositions: lendingOps.setLendingPositions,
    createLendingPosition: lendingOps.createLendingPosition,
    withdrawLending: lendingOps.withdrawLending,
    setBorrowingPositions: borrowingOps.setBorrowingPositions,
    createBorrowingPosition: borrowingOps.createBorrowingPosition,
    repayBorrowing: borrowingOps.repayBorrowing
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
};
