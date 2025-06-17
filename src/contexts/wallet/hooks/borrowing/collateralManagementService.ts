
interface LockedCollateral {
  positionId: string;
  asset: string;
  amount: number;
  lockedAt: number;
  borrowedAsset: string;
  borrowedAmount: number;
}

class CollateralManager {
  private lockedCollateral: Map<string, LockedCollateral> = new Map();

  constructor() {
    this.loadFromStorage();
  }

  // Lock collateral for a borrowing position
  lockCollateral(
    positionId: string,
    asset: string,
    amount: number,
    borrowedAsset: string,
    borrowedAmount: number
  ): boolean {
    const collateral: LockedCollateral = {
      positionId,
      asset,
      amount,
      lockedAt: Date.now(),
      borrowedAsset,
      borrowedAmount
    };

    this.lockedCollateral.set(positionId, collateral);
    this.saveToStorage();

    console.log("🔒 [COLLATERAL] Locked:", {
      positionId,
      asset,
      amount,
      borrowedAsset,
      borrowedAmount
    });

    return true;
  }

  // Unlock collateral when position is repaid
  unlockCollateral(positionId: string): LockedCollateral | null {
    const collateral = this.lockedCollateral.get(positionId);
    
    if (!collateral) {
      console.warn("⚠️ [COLLATERAL] No locked collateral found for position:", positionId);
      return null;
    }

    this.lockedCollateral.delete(positionId);
    this.saveToStorage();

    console.log("🔓 [COLLATERAL] Unlocked:", collateral);
    return collateral;
  }

  // Get locked amount for a specific asset
  getLockedAmount(asset: string): number {
    let total = 0;
    for (const collateral of this.lockedCollateral.values()) {
      if (collateral.asset.toUpperCase() === asset.toUpperCase()) {
        total += collateral.amount;
      }
    }
    return total;
  }

  // Get available balance (total - locked)
  getAvailableBalance(asset: string, totalBalance: number): number {
    const lockedAmount = this.getLockedAmount(asset);
    const available = Math.max(0, totalBalance - lockedAmount);
    
    console.log("💰 [COLLATERAL] Available balance:", {
      asset,
      totalBalance,
      lockedAmount,
      available
    });
    
    return available;
  }

  // Get all locked collateral
  getAllLockedCollateral(): LockedCollateral[] {
    return Array.from(this.lockedCollateral.values());
  }

  // Get locked collateral for a specific position
  getLockedCollateralByPosition(positionId: string): LockedCollateral | null {
    return this.lockedCollateral.get(positionId) || null;
  }

  // Check if user has enough available balance
  hasAvailableBalance(asset: string, requiredAmount: number, totalBalance: number): boolean {
    const availableBalance = this.getAvailableBalance(asset, totalBalance);
    return availableBalance >= requiredAmount;
  }

  // Get total locked value in USD (would need price data)
  getTotalLockedValue(prices: { symbol: string; price: number }[]): number {
    let totalValue = 0;
    
    for (const collateral of this.lockedCollateral.values()) {
      const priceData = prices.find(p => p.symbol.toUpperCase() === collateral.asset.toUpperCase());
      if (priceData) {
        totalValue += collateral.amount * priceData.price;
      }
    }
    
    return totalValue;
  }

  // Persistence methods
  private saveToStorage(): void {
    const data = Array.from(this.lockedCollateral.entries());
    localStorage.setItem('locked_collateral', JSON.stringify(data));
  }

  private loadFromStorage(): void {
    try {
      const data = localStorage.getItem('locked_collateral');
      if (data) {
        const entries = JSON.parse(data);
        this.lockedCollateral = new Map(entries);
        console.log("📂 [COLLATERAL] Loaded from storage:", this.lockedCollateral.size, "positions");
      }
    } catch (error) {
      console.error("❌ [COLLATERAL] Failed to load from storage:", error);
    }
  }

  // Clean up orphaned collateral (positions that no longer exist)
  cleanupOrphanedCollateral(activeBorrowingPositionIds: string[]): void {
    let cleanedCount = 0;
    
    for (const [positionId] of this.lockedCollateral.entries()) {
      if (!activeBorrowingPositionIds.includes(positionId)) {
        this.lockedCollateral.delete(positionId);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      this.saveToStorage();
      console.log("🧹 [COLLATERAL] Cleaned up orphaned collateral:", cleanedCount, "positions");
    }
  }
}

// Export singleton instance
export const collateralManager = new CollateralManager();

export const collateralManagementService = {
  lockCollateral: (positionId: string, asset: string, amount: number, borrowedAsset: string, borrowedAmount: number) => {
    return collateralManager.lockCollateral(positionId, asset, amount, borrowedAsset, borrowedAmount);
  },

  unlockCollateral: (positionId: string) => {
    return collateralManager.unlockCollateral(positionId);
  },

  getAvailableBalance: (asset: string, totalBalance: number) => {
    return collateralManager.getAvailableBalance(asset, totalBalance);
  },

  getLockedAmount: (asset: string) => {
    return collateralManager.getLockedAmount(asset);
  },

  hasAvailableBalance: (asset: string, requiredAmount: number, totalBalance: number) => {
    return collateralManager.hasAvailableBalance(asset, requiredAmount, totalBalance);
  },

  getAllLockedCollateral: () => {
    return collateralManager.getAllLockedCollateral();
  },

  getLockedCollateralByPosition: (positionId: string) => {
    return collateralManager.getLockedCollateralByPosition(positionId);
  },

  getTotalLockedValue: (prices: { symbol: string; price: number }[]) => {
    return collateralManager.getTotalLockedValue(prices);
  },

  cleanupOrphanedCollateral: (activeBorrowingPositionIds: string[]) => {
    return collateralManager.cleanupOrphanedCollateral(activeBorrowingPositionIds);
  }
};

export type { LockedCollateral };
