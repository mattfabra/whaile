
import { Asset, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { loadLendingPositions, saveLendingPositions, loadBorrowingPositions, saveBorrowingPositions } from "../storage";

export interface OperationSnapshot {
  id: string;
  timestamp: Date;
  operationType: string;
  lendingPositions: LendingPosition[];
  borrowingPositions: BorrowingPosition[];
  assets: Asset[];
  balance: number;
}

export class OperationRollback {
  private static snapshots: Map<string, OperationSnapshot> = new Map();
  private static maxSnapshots = 10; // Keep only last 10 snapshots
  
  /**
   * Creates a snapshot before a critical operation
   */
  static createSnapshot(
    operationType: string,
    assets: Asset[],
    balance: number
  ): string {
    const snapshotId = `${operationType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const snapshot: OperationSnapshot = {
      id: snapshotId,
      timestamp: new Date(),
      operationType,
      lendingPositions: [...loadLendingPositions()],
      borrowingPositions: [...loadBorrowingPositions()],
      assets: [...assets],
      balance
    };
    
    this.snapshots.set(snapshotId, snapshot);
    
    // Clean up old snapshots
    if (this.snapshots.size > this.maxSnapshots) {
      const oldestKey = Array.from(this.snapshots.keys())[0];
      this.snapshots.delete(oldestKey);
    }
    
    console.log(`📸 [ROLLBACK] Snapshot created: ${snapshotId} for ${operationType}`);
    return snapshotId;
  }
  
  /**
   * Rolls back to a specific snapshot
   */
  static rollbackToSnapshot(
    snapshotId: string,
    setAssets: (assets: Asset[]) => void,
    setBalance: (balance: number) => void
  ): boolean {
    const snapshot = this.snapshots.get(snapshotId);
    
    if (!snapshot) {
      console.error(`❌ [ROLLBACK] Snapshot not found: ${snapshotId}`);
      return false;
    }
    
    try {
      console.log(`🔄 [ROLLBACK] Rolling back to snapshot: ${snapshotId} (${snapshot.operationType})`);
      
      // Restore lending and borrowing positions
      saveLendingPositions(snapshot.lendingPositions);
      saveBorrowingPositions(snapshot.borrowingPositions);
      
      // Restore assets and balance
      setAssets(snapshot.assets);
      setBalance(snapshot.balance);
      
      // Trigger portfolio update
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'rollback',
          snapshotId,
          operationType: snapshot.operationType
        }
      }));
      
      console.log(`✅ [ROLLBACK] Successfully rolled back to ${snapshotId}`);
      return true;
    } catch (error) {
      console.error(`❌ [ROLLBACK] Error during rollback:`, error);
      return false;
    }
  }
  
  /**
   * Removes a snapshot after successful operation
   */
  static removeSnapshot(snapshotId: string) {
    if (this.snapshots.delete(snapshotId)) {
      console.log(`🗑️ [ROLLBACK] Snapshot removed: ${snapshotId}`);
    }
  }
  
  /**
   * Lists all available snapshots
   */
  static listSnapshots(): OperationSnapshot[] {
    return Array.from(this.snapshots.values()).sort(
      (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
    );
  }
  
  /**
   * Clears all snapshots
   */
  static clearSnapshots() {
    this.snapshots.clear();
    console.log("🧹 [ROLLBACK] All snapshots cleared");
  }
  
  /**
   * Gets snapshot statistics
   */
  static getStatistics() {
    return {
      totalSnapshots: this.snapshots.size,
      maxSnapshots: this.maxSnapshots,
      oldestSnapshot: this.snapshots.size > 0 ? 
        Math.min(...Array.from(this.snapshots.values()).map(s => s.timestamp.getTime())) : null,
      newestSnapshot: this.snapshots.size > 0 ? 
        Math.max(...Array.from(this.snapshots.values()).map(s => s.timestamp.getTime())) : null
    };
  }
}
