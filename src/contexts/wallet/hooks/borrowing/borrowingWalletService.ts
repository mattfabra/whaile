
export const borrowingWalletService = {
  lockCollateral: (collateralAsset: string, collateralAmount: number) => {
    console.log("🔒 [BORROWING] Starting collateral lock process:", { 
      asset: collateralAsset, 
      amount: collateralAmount 
    });
    
    // Use a more specific event to ensure proper handling
    const lockCollateralEvent = new CustomEvent('lock-collateral', {
      detail: { 
        asset: collateralAsset, 
        amount: collateralAmount,
        source: 'collateral-locked',
        timestamp: Date.now()
      }
    });
    
    console.log("🔒 [BORROWING] Dispatching lock-collateral event:", lockCollateralEvent.detail);
    window.dispatchEvent(lockCollateralEvent);
    
    // Also dispatch the generic event for backward compatibility
    const addFundsEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: collateralAsset, 
        amount: -collateralAmount,
        source: 'collateral-locked'
      }
    });
    window.dispatchEvent(addFundsEvent);
    
    console.log("🔒 [BORROWING] Collateral lock events dispatched");
  },

  addBorrowedAsset: (asset: string, amount: number) => {
    console.log("💰 [BORROWING] Adding borrowed asset to wallet:", { 
      asset, 
      amount 
    });
    
    const addBorrowedAssetEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: asset, 
        amount: amount,
        source: 'borrowing-created',
        timestamp: Date.now()
      }
    });
    window.dispatchEvent(addBorrowedAssetEvent);
    
    console.log("💰 [BORROWING] Borrowed asset added successfully");
  },

  deductRepayment: (asset: string, amount: number) => {
    console.log("💸 [REPAY] Deducting repayment from wallet:", { 
      asset, 
      amount 
    });
    
    const deductFundsEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: asset, 
        amount: -amount,
        source: 'borrowing-repayment'
      }
    });
    window.dispatchEvent(deductFundsEvent);
    
    console.log("💸 [REPAY] Repayment deducted successfully");
  },

  returnCollateral: (collateralAsset: string, collateralAmount: number) => {
    console.log("🔓 [REPAY] Returning collateral to wallet:", { 
      asset: collateralAsset, 
      amount: collateralAmount 
    });
    
    const returnCollateralEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: collateralAsset, 
        amount: collateralAmount,
        source: 'collateral-return'
      }
    });
    window.dispatchEvent(returnCollateralEvent);
    
    console.log("🔓 [REPAY] Collateral returned successfully");
  },

  removeBorrowedAsset: (asset: string, amount: number) => {
    console.log("📤 [REPAY] Removing originally borrowed amount from wallet:", { 
      asset, 
      amount 
    });
    
    const removeBorrowedAssetEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: asset, 
        amount: -amount,
        source: 'borrowed-asset-removal'
      }
    });
    window.dispatchEvent(removeBorrowedAssetEvent);
    
    console.log("📤 [REPAY] Originally borrowed amount removed successfully");
  },

  // New method to verify collateral was actually locked
  verifyCollateralLocked: (collateralAsset: string, collateralAmount: number, assets: any[]): boolean => {
    const asset = assets.find(a => a.symbol.toUpperCase() === collateralAsset.toUpperCase());
    const hasEnough = asset && asset.amount >= collateralAmount;
    
    console.log("🔍 [BORROWING] Verifying collateral availability:", {
      asset: collateralAsset,
      required: collateralAmount,
      available: asset?.amount || 0,
      hasEnough
    });
    
    return hasEnough;
  }
};
