/**
 * Audit Log Service
 * Records and tracks all significant system actions for compliance and security
 */

export type AuditAction = 
  | 'user.login'
  | 'user.logout'
  | 'user.register'
  | 'user.delete'
  | 'kyc.submit'
  | 'kyc.approve'
  | 'kyc.reject'
  | 'transaction.create'
  | 'transaction.cancel'
  | 'wallet.connect'
  | 'wallet.disconnect'
  | 'settings.update'
  | 'admin.action'
  | 'compliance.alert'
  | 'security.violation';

export interface AuditLog {
  id: string;
  timestamp: Date;
  userId?: string;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  details: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
  errorMessage?: string;
}

export interface AuditLogQuery {
  userId?: string;
  action?: AuditAction;
  startDate?: Date;
  endDate?: Date;
  resource?: string;
  success?: boolean;
  limit?: number;
}

class AuditLogService {
  private logs: AuditLog[] = [];
  private readonly maxLogsInMemory = 10000;

  /**
   * Create audit log entry
   */
  log(entry: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    const logEntry: AuditLog = {
      id: this.generateId(),
      timestamp: new Date(),
      ...entry
    };

    this.logs.push(logEntry);

    // Trim logs if exceeding limit
    if (this.logs.length > this.maxLogsInMemory) {
      this.logs = this.logs.slice(-this.maxLogsInMemory);
    }

    // In production, this would also persist to database
    this.persistLog(logEntry);

    return logEntry;
  }

  /**
   * Query audit logs
   */
  query(query: AuditLogQuery): AuditLog[] {
    let results = [...this.logs];

    // Apply filters
    if (query.userId) {
      results = results.filter(log => log.userId === query.userId);
    }

    if (query.action) {
      results = results.filter(log => log.action === query.action);
    }

    if (query.resource) {
      results = results.filter(log => log.resource === query.resource);
    }

    if (query.success !== undefined) {
      results = results.filter(log => log.success === query.success);
    }

    if (query.startDate) {
      results = results.filter(log => log.timestamp >= query.startDate!);
    }

    if (query.endDate) {
      results = results.filter(log => log.timestamp <= query.endDate!);
    }

    // Sort by timestamp descending
    results.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // Apply limit
    if (query.limit) {
      results = results.slice(0, query.limit);
    }

    return results;
  }

  /**
   * Get user activity summary
   */
  getUserActivity(userId: string, days: number = 30): {
    totalActions: number;
    successfulActions: number;
    failedActions: number;
    actionBreakdown: Record<AuditAction, number>;
    recentActivity: AuditLog[];
  } {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const userLogs = this.query({
      userId,
      startDate
    });

    const actionBreakdown: Record<string, number> = {};
    let successfulActions = 0;
    let failedActions = 0;

    userLogs.forEach(log => {
      actionBreakdown[log.action] = (actionBreakdown[log.action] || 0) + 1;
      if (log.success) {
        successfulActions++;
      } else {
        failedActions++;
      }
    });

    return {
      totalActions: userLogs.length,
      successfulActions,
      failedActions,
      actionBreakdown: actionBreakdown as Record<AuditAction, number>,
      recentActivity: userLogs.slice(0, 10)
    };
  }

  /**
   * Generate compliance report
   */
  generateComplianceReport(startDate: Date, endDate: Date): {
    period: string;
    totalLogs: number;
    securityViolations: number;
    failedAttempts: number;
    kycActions: number;
    transactionActions: number;
    uniqueUsers: number;
  } {
    const logs = this.query({ startDate, endDate });

    const securityViolations = logs.filter(
      log => log.action === 'security.violation'
    ).length;

    const failedAttempts = logs.filter(log => !log.success).length;

    const kycActions = logs.filter(
      log => log.action.startsWith('kyc.')
    ).length;

    const transactionActions = logs.filter(
      log => log.action.startsWith('transaction.')
    ).length;

    const uniqueUsers = new Set(
      logs.map(log => log.userId).filter(Boolean)
    ).size;

    return {
      period: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`,
      totalLogs: logs.length,
      securityViolations,
      failedAttempts,
      kycActions,
      transactionActions,
      uniqueUsers
    };
  }

  /**
   * Export logs to CSV
   */
  exportToCSV(logs: AuditLog[]): string {
    const headers = [
      'Timestamp',
      'User ID',
      'Action',
      'Resource',
      'Resource ID',
      'Success',
      'IP Address',
      'Details'
    ].join(',');

    const rows = logs.map(log => [
      log.timestamp.toISOString(),
      log.userId || 'N/A',
      log.action,
      log.resource,
      log.resourceId || 'N/A',
      log.success ? 'Yes' : 'No',
      log.ipAddress || 'N/A',
      JSON.stringify(log.details).replace(/,/g, ';')
    ].join(','));

    return [headers, ...rows].join('\n');
  }

  /**
   * Clear old logs (data retention policy)
   */
  clearOldLogs(daysToKeep: number = 90): number {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const initialCount = this.logs.length;
    this.logs = this.logs.filter(log => log.timestamp >= cutoffDate);
    const deletedCount = initialCount - this.logs.length;

    console.log(`Cleared ${deletedCount} audit logs older than ${daysToKeep} days`);
    
    return deletedCount;
  }

  private generateId(): string {
    return `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private persistLog(log: AuditLog): void {
    // In production, persist to database
    // For now, just log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log('[Audit Log]', log);
    }
  }
}

export const auditLogService = new AuditLogService();
