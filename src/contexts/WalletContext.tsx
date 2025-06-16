
import { createContext, useContext, useState, useEffect } from "react";
import { WalletContextType } from "@/types/wallet";
import { usePortfolioState } from "./wallet/hooks/usePortfolioState";
import { useWalletOperations } from "./wallet/hooks/useWalletOperations";
import { useInterestAccrual } from "./wallet/useInterestAccrual";
import { useWalletInitialization } from "./wallet/hooks/useWalletInitialization";
import { usePortfolioUpdates } from "./wallet/hooks/usePortfolioUpdates";
import { useWalletPersistence } from "./wallet/hooks/useWalletPersistence";

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  console.log("🏦 [WALLET PROVIDER] Initializing WalletProvider");
  
  const portfolioState = usePortfolioState();
  const { assetOps, stakingOps } = useWalletOperations(
    [], // Initial assets
    0, // Initial balance
    portfolioState.stakingPositions // Pass existing staking positions to operations
  );
  
  useInterestAccrual(
    stakingOps.setStakingPositions,
    portfolioState.setLendingPositions,
    portfolioState.setBorrowingPositions
  );
  
  useWalletInitialization(assetOps);
  usePortfolioUpdates(assetOps.assets, assetOps.setAssets);
  useWalletPersistence(
    assetOps.assets,
    assetOps.balance,
    portfolioState.initialized,
    portfolioState.lendingPositions,
    portfolioState.borrowingPositions,
    stakingOps.stakingPositions // Pass staking positions to wallet persistence
  );
  
  // Calculate effective balance from USDT assets
  const calculateEffectiveBalance = (): number => {
    const usdtAsset = assetOps.assets.find(asset => asset.symbol.toUpperCase() === 'USDT');
    const usdtAmount = usdtAsset ? usdtAsset.amount : 0;
    return assetOps.balance + usdtAmount;
  };
  
  // Enhanced addFunds that handles both balance and USDT assets with detailed logging
  const enhancedAddFunds = (amount: number) => {
    console.log(`💰 [WALLET] Balance Update: ${amount > 0 ? '+' : ''}${amount.toFixed(2)}`);
    
    // If we have negative amount (spending), try to use USDT first
    if (amount < 0) {
      const absAmount = Math.abs(amount);
      const usdtAssetIndex = assetOps.assets.findIndex(asset => asset.symbol.toUpperCase() === 'USDT');
      
      if (usdtAssetIndex >= 0) {
        const usdtAsset = assetOps.assets[usdtAssetIndex];
        
        if (usdtAsset.amount >= absAmount) {
          // Deduct from USDT
          const newAssets = [...assetOps.assets];
          newAssets[usdtAssetIndex] = {
            ...usdtAsset,
            amount: usdtAsset.amount - absAmount,
            value: (usdtAsset.amount - absAmount)
          };
          assetOps.setAssets(newAssets);
          
          console.log(`💸 [WALLET] Deducted ${absAmount} from USDT. New USDT balance: ${newAssets[usdtAssetIndex].amount}`);
        } else {
          // Partial deduction from USDT, rest from balance
          const remainingAmount = absAmount - usdtAsset.amount;
          
          // Clear USDT
          const newAssets = [...assetOps.assets];
          newAssets[usdtAssetIndex] = {
            ...usdtAsset,
            amount: 0,
            value: 0
          };
          assetOps.setAssets(newAssets);
          
          // Deduct remaining from balance
          assetOps.addFunds(-remainingAmount);
          
          console.log(`💸 [WALLET] Deducted all USDT (${usdtAsset.amount}) and ${remainingAmount} from balance`);
        }
      } else {
        // No USDT, use regular balance
        assetOps.addFunds(amount);
      }
    } else {
      // Positive amount (adding funds), add to balance
      assetOps.addFunds(amount);
    }
    
    // Dispatch balance update event for real-time UI updates
    const newEffectiveBalance = calculateEffectiveBalance();
    const event = new CustomEvent('dex-balance-updated', {
      detail: { newBalance: newEffectiveBalance, change: amount }
    });
    window.dispatchEvent(event);
  };

  // Enhanced listener for add-funds-to-wallet events with detailed logging
  useEffect(() => {
    const handleAddFunds = (event: CustomEvent) => {
      const { asset, amount, source } = event.detail;
      console.log(`🔄 [WALLET] Adding funds: ${amount} ${asset} (source: ${source})`);
      
      if (asset.toUpperCase() === 'USDT') {
        // Add to USDT asset directly
        const existingAssetIndex = assetOps.assets.findIndex(a => a.symbol.toUpperCase() === 'USDT');
        
        if (existingAssetIndex >= 0) {
          const newAssets = [...assetOps.assets];
          const currentAmount = newAssets[existingAssetIndex].amount;
          const newAmount = Math.max(0, currentAmount + amount);
          
          newAssets[existingAssetIndex] = {
            ...newAssets[existingAssetIndex],
            amount: newAmount,
            value: newAmount
          };
          assetOps.setAssets(newAssets);
          console.log(`📈 [WALLET] USDT updated: ${currentAmount} → ${newAmount} (${amount > 0 ? '+' : ''}${amount})`);
        } else if (amount > 0) {
          // Create new USDT asset
          assetOps.setAssets([...assetOps.assets, {
            symbol: 'USDT',
            name: 'Tether',
            amount: amount,
            value: amount
          }]);
          console.log(`✨ [WALLET] New USDT asset created with ${amount} USDT`);
        }
      } else {
        // For other assets, handle them properly
        const existingAssetIndex = assetOps.assets.findIndex(a => a.symbol.toUpperCase() === asset.toUpperCase());
        
        if (existingAssetIndex >= 0) {
          const newAssets = [...assetOps.assets];
          const currentAmount = newAssets[existingAssetIndex].amount;
          const newAmount = Math.max(0, currentAmount + amount);
          
          newAssets[existingAssetIndex] = {
            ...newAssets[existingAssetIndex],
            amount: newAmount,
            value: newAmount // Simplified - in reality would use market price
          };
          assetOps.setAssets(newAssets);
          console.log(`📈 [WALLET] ${asset} updated: ${currentAmount} → ${newAmount} (${amount > 0 ? '+' : ''}${amount})`);
        } else if (amount > 0) {
          // Create new asset
          assetOps.setAssets([...assetOps.assets, {
            symbol: asset,
            name: asset,
            amount: amount,
            value: amount // Simplified
          }]);
          console.log(`✨ [WALLET] New ${asset} asset created with ${amount} ${asset}`);
        }
      }
    };

    window.addEventListener('add-funds-to-wallet', handleAddFunds as EventListener);
    
    return () => {
      window.removeEventListener('add-funds-to-wallet', handleAddFunds as EventListener);
    };
  }, [assetOps.assets, assetOps.setAssets]);
  
  const value: WalletContextType = {
    balance: calculateEffectiveBalance(), // Use calculated effective balance
    // Enhanced asset filtering with better validation
    assets: assetOps.assets.filter(asset => asset.amount > 0.00001),
    stakingPositions: stakingOps.stakingPositions,
    lendingPositions: portfolioState.lendingPositions,
    borrowingPositions: portfolioState.borrowingPositions,
    transactions: assetOps.transactions,
    addFunds: enhancedAddFunds,
    buyAsset: assetOps.buyAsset,
    sellAsset: assetOps.sellAsset,
    createStakingPosition: stakingOps.createStakingPosition,
    createLendingPosition: portfolioState.createLendingPosition,
    createBorrowingPosition: portfolioState.createBorrowingPosition,
    withdrawStaking: stakingOps.withdrawStaking,
    withdrawLending: portfolioState.withdrawLending,
    repayBorrowing: portfolioState.repayBorrowing,
    addAsset: (symbol: string, amount: number, value: number) => {
      console.log(`➕ [WALLET] Adding asset: ${amount} ${symbol}`);
      const existingAssetIndex = assetOps.assets.findIndex(a => a.symbol === symbol);
      
      if (existingAssetIndex >= 0) {
        const newAssets = [...assetOps.assets];
        newAssets[existingAssetIndex].amount += amount;
        newAssets[existingAssetIndex].value += value;
        assetOps.setAssets(newAssets);
        console.log(`📈 [WALLET] ${symbol} increased by ${amount}`);
      } else {
        assetOps.setAssets([...assetOps.assets, { 
          symbol, 
          name: symbol,
          amount, 
          value 
        }]);
        console.log(`✨ [WALLET] New ${symbol} asset created`);
      }
    },
    addAssetDirectly: assetOps.addAssetDirectly,
    setAssets: assetOps.setAssets,
    setBorrowingPositions: portfolioState.setBorrowingPositions
  };

  console.log("🏦 [WALLET PROVIDER] Context value created, rendering children");

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  console.log("🏦 [USE WALLET] Hook called");
  const context = useContext(WalletContext);
  if (context === undefined) {
    console.error("🚨 [USE WALLET] Context is undefined - useWallet must be used within a WalletProvider");
    throw new Error("useWallet must be used within a WalletProvider");
  }
  console.log("🏦 [USE WALLET] Context found successfully");
  return context;
};
