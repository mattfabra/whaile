
export const borrowingWalletService = {
  lockCollateral: (collateralAsset: string, collateralAmount: number) => {
    console.log("🔒 [BORROWING] Locking collateral:", { 
      asset: collateralAsset, 
      amount: collateralAmount 
    });
    
    const lockCollateralEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: collateralAsset, 
        amount: -collateralAmount,
        source: 'collateral-locked'
      }
    });
    window.dispatchEvent(lockCollateralEvent);
    
    console.log("🔒 [BORROWING] Collateral locked successfully");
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
        source: 'borrowing-created'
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
  }
};
