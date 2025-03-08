
import { createContext, useContext } from "react";
import { useAssetOperations } from "./wallet/useAssetOperations";
import { useStakingOperations } from "./wallet/useStakingOperations";
import { useLendingOperations } from "./wallet/useLendingOperations";
import { useBorrowingOperations } from "./wallet/useBorrowingOperations";
import { useInterestAccrual } from "./wallet/useInterestAccrual";
import { initialState } from "./wallet/initialState";
import { WalletContextType } from "@/types/wallet";

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const assetOps = useAssetOperations();
  const stakingOps = useStakingOperations();
  const lendingOps = useLendingOperations();
  const borrowingOps = useBorrowingOperations();
  
  useInterestAccrual();
  
  const value = {
    ...initialState,
    ...assetOps,
    ...stakingOps,
    ...lendingOps,
    ...borrowingOps,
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
