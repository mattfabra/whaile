
export const borrowingWalletService = {
  lockCollateral: (collateralAsset: string, collateralAmount: number) => {
    const lockCollateralEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: collateralAsset, 
        amount: -collateralAmount,
        source: 'collateral-locked'
      }
    });
    window.dispatchEvent(lockCollateralEvent);
    console.log("🔒 [BORROWING] Collateral locked:", { collateralAsset, collateralAmount });
  },

  addBorrowedAsset: (asset: string, amount: number) => {
    const addBorrowedAssetEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: asset, 
        amount: amount,
        source: 'borrowing-created'
      }
    });
    window.dispatchEvent(addBorrowedAssetEvent);
    console.log("💰 [BORROWING] Borrowed asset added to wallet:", { asset, amount });
  },

  deductRepayment: (asset: string, amount: number) => {
    const deductFundsEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: asset, 
        amount: -amount,
        source: 'borrowing-repayment'
      }
    });
    window.dispatchEvent(deductFundsEvent);
    console.log("💸 [REPAY] Repayment deducted from wallet:", { asset, amount });
  },

  returnCollateral: (collateralAsset: string, collateralAmount: number) => {
    const returnCollateralEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: collateralAsset, 
        amount: collateralAmount,
        source: 'collateral-return'
      }
    });
    window.dispatchEvent(returnCollateralEvent);
    console.log("🔓 [REPAY] Collateral returned to wallet:", { asset: collateralAsset, amount: collateralAmount });
  },

  removeBorrowedAsset: (asset: string, amount: number) => {
    const removeBorrowedAssetEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: asset, 
        amount: -amount,
        source: 'borrowed-asset-removal'
      }
    });
    window.dispatchEvent(removeBorrowedAssetEvent);
    console.log("📤 [REPAY] Originally borrowed amount removed from wallet:", { asset, amount });
  }
};
