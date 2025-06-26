
import { Asset, LendingPosition, BorrowingPosition } from "@/types/wallet";
import { SystemIntegrityChecker } from "../validation/systemIntegrity";
import { ConsolidatedLendingOperations } from "./consolidatedOperations";

export interface SystemMonitoringConfig {
  autoCleanupEnabled: boolean;
  healthCheckInterval: number; // milliseconds
  alertThreshold: number; // number of critical issues to trigger alert
}

export class SystemMonitoring {
  private static config: SystemMonitoringConfig = {
    autoCleanupEnabled: true,
    healthCheckInterval: 30000, // 30 seconds
    alertThreshold: 1
  };
  
  private static monitoringInterval: NodeJS.Timeout | null = null;
  private static lastHealthReport: any = null;
  
  /**
   * Starts automatic system monitoring
   */
  static startMonitoring(
    getAssets: () => Asset[],
    getBalance: () => number,
    getPrices: () => { symbol: string; price: number }[] = () => []
  ) {
    console.log("🔍 [SYSTEM MONITOR] Starting automatic monitoring...");
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
    
    this.monitoringInterval = setInterval(() => {
      this.performScheduledHealthCheck(getAssets(), getBalance(), getPrices());
    }, this.config.healthCheckInterval);
    
    // Perform initial check
    setTimeout(() => {
      this.performScheduledHealthCheck(getAssets(), getBalance(), getPrices());
    }, 5000); // Wait 5 seconds for system to stabilize
  }
  
  /**
   * Stops automatic monitoring
   */
  static stopMonitoring() {
    console.log("🛑 [SYSTEM MONITOR] Stopping monitoring...");
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }
  
  /**
   * Performs a scheduled health check
   */
  private static performScheduledHealthCheck(
    assets: Asset[],
    balance: number,
    prices: { symbol: string; price: number }[]
  ) {
    try {
      const result = ConsolidatedLendingOperations.performSystemCheck(assets, balance, prices);
      
      if (!result.success && result.integrityReport) {
        const criticalIssues = result.integrityReport.criticalIssues?.length || 0;
        
        console.warn("⚠️ [SYSTEM MONITOR] Health check detected issues:", {
          criticalIssues,
          warnings: result.integrityReport.warnings?.length || 0,
          threshold: this.config.alertThreshold
        });
        
        // Auto-cleanup if enabled and issues are detected
        if (this.config.autoCleanupEnabled && criticalIssues > 0) {
          console.log("🧹 [SYSTEM MONITOR] Triggering automatic cleanup...");
          ConsolidatedLendingOperations.cleanupSystem(assets, balance);
        }
        
        // Store last report for debugging
        this.lastHealthReport = result.integrityReport;
        
        // Dispatch event for UI components to react
        window.dispatchEvent(new CustomEvent('system-health-alert', {
          detail: {
            report: result.integrityReport,
            autoCleanupTriggered: this.config.autoCleanupEnabled && criticalIssues > 0
          }
        }));
      } else {
        // System is healthy
        if (this.lastHealthReport && !this.lastHealthReport.healthy) {
          console.log("✅ [SYSTEM MONITOR] System health restored");
          window.dispatchEvent(new CustomEvent('system-health-restored'));
        }
        this.lastHealthReport = result.integrityReport;
      }
    } catch (error) {
      console.error("❌ [SYSTEM MONITOR] Error during health check:", error);
    }
  }
  
  /**
   * Updates monitoring configuration
   */
  static updateConfig(newConfig: Partial<SystemMonitoringConfig>) {
    this.config = { ...this.config, ...newConfig };
    console.log("⚙️ [SYSTEM MONITOR] Configuration updated:", this.config);
  }
  
  /**
   * Gets the last health report
   */
  static getLastHealthReport() {
    return this.lastHealthReport;
  }
  
  /**
   * Forces an immediate health check
   */
  static forceHealthCheck(
    assets: Asset[],
    balance: number,
    prices: { symbol: string; price: number }[] = []
  ) {
    console.log("🔧 [SYSTEM MONITOR] Forcing immediate health check...");
    return this.performScheduledHealthCheck(assets, balance, prices);
  }
}
