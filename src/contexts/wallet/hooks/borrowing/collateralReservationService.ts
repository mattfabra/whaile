
interface CollateralReservation {
  asset: string;
  amount: number;
  reservationId: string;
  timestamp: number;
}

class CollateralReservationManager {
  private reservations: Map<string, CollateralReservation> = new Map();

  // Create a reservation without subtracting from balance
  createReservation(asset: string, amount: number): string {
    const reservationId = `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const reservation: CollateralReservation = {
      asset,
      amount,
      reservationId,
      timestamp: Date.now()
    };
    
    this.reservations.set(reservationId, reservation);
    
    console.log("🔒 [RESERVATION] Created collateral reservation:", {
      reservationId,
      asset,
      amount,
      totalReservations: this.reservations.size
    });
    
    return reservationId;
  }

  // Get available balance considering reservations
  getAvailableBalance(asset: string, totalBalance: number): number {
    let reservedAmount = 0;
    
    for (const reservation of this.reservations.values()) {
      if (reservation.asset.toUpperCase() === asset.toUpperCase()) {
        reservedAmount += reservation.amount;
      }
    }
    
    const availableBalance = totalBalance - reservedAmount;
    
    console.log("💰 [RESERVATION] Available balance calculation:", {
      asset,
      totalBalance,
      reservedAmount,
      availableBalance
    });
    
    return Math.max(0, availableBalance);
  }

  // Convert reservation to actual lock (subtract from balance)
  confirmReservation(reservationId: string): CollateralReservation | null {
    const reservation = this.reservations.get(reservationId);
    
    if (!reservation) {
      console.error("❌ [RESERVATION] Reservation not found:", reservationId);
      return null;
    }
    
    // Remove from reservations and return for actual locking
    this.reservations.delete(reservationId);
    
    console.log("✅ [RESERVATION] Reservation confirmed and removed:", {
      reservationId,
      asset: reservation.asset,
      amount: reservation.amount,
      remainingReservations: this.reservations.size
    });
    
    return reservation;
  }

  // Cancel a reservation
  cancelReservation(reservationId: string): boolean {
    const reservation = this.reservations.get(reservationId);
    
    if (!reservation) {
      console.warn("⚠️ [RESERVATION] Attempted to cancel non-existent reservation:", reservationId);
      return false;
    }
    
    this.reservations.delete(reservationId);
    
    console.log("🔄 [RESERVATION] Reservation cancelled:", {
      reservationId,
      asset: reservation.asset,
      amount: reservation.amount,
      remainingReservations: this.reservations.size
    });
    
    return true;
  }

  // Get all reservations for debugging
  getAllReservations(): CollateralReservation[] {
    return Array.from(this.reservations.values());
  }

  // Clean up old reservations (older than 5 minutes)
  cleanupExpiredReservations(): void {
    const fiveMinutesAgo = Date.now() - (5 * 60 * 1000);
    let cleanedCount = 0;
    
    for (const [id, reservation] of this.reservations.entries()) {
      if (reservation.timestamp < fiveMinutesAgo) {
        this.reservations.delete(id);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      console.log("🧹 [RESERVATION] Cleaned up expired reservations:", {
        cleanedCount,
        remainingReservations: this.reservations.size
      });
    }
  }
}

// Export singleton instance
export const collateralReservationManager = new CollateralReservationManager();

export const collateralReservationService = {
  // Reserve collateral without subtracting from balance
  reserveCollateral: (asset: string, amount: number): string => {
    return collateralReservationManager.createReservation(asset, amount);
  },

  // Check if user has enough available balance (considering reservations)
  hasAvailableBalance: (asset: string, requiredAmount: number, assets: any[]): { hasBalance: boolean; availableAmount: number } => {
    const userAsset = assets.find(a => a.symbol.toUpperCase() === asset.toUpperCase());
    const totalBalance = userAsset?.amount || 0;
    const availableBalance = collateralReservationManager.getAvailableBalance(asset, totalBalance);
    
    return {
      hasBalance: availableBalance >= requiredAmount,
      availableAmount: availableBalance
    };
  },

  // Confirm reservation and actually lock the collateral
  confirmAndLockCollateral: (reservationId: string): boolean => {
    const reservation = collateralReservationManager.confirmReservation(reservationId);
    
    if (!reservation) {
      return false;
    }
    
    // Now actually subtract from balance
    const lockEvent = new CustomEvent('add-funds-to-wallet', {
      detail: { 
        asset: reservation.asset, 
        amount: -reservation.amount,
        source: 'collateral-confirmed-lock',
        reservationId: reservationId
      }
    });
    window.dispatchEvent(lockEvent);
    
    return true;
  },

  // Cancel reservation (no balance changes needed)
  cancelReservation: (reservationId: string): boolean => {
    return collateralReservationManager.cancelReservation(reservationId);
  },

  // Get available balance for an asset
  getAvailableBalance: (asset: string, assets: any[]): number => {
    const userAsset = assets.find(a => a.symbol.toUpperCase() === asset.toUpperCase());
    const totalBalance = userAsset?.amount || 0;
    return collateralReservationManager.getAvailableBalance(asset, totalBalance);
  }
};
