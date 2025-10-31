/**
 * KYC/AML Compliance Service
 * Handles Know Your Customer and Anti-Money Laundering compliance
 */

export type KYCStatus = 'not_started' | 'pending' | 'approved' | 'rejected' | 'requires_review';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface KYCData {
  userId: string;
  status: KYCStatus;
  firstName: string;
  lastName: string;
  dateOfBirth: Date;
  nationality: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  documents: KYCDocument[];
  verifiedAt?: Date;
  riskLevel: RiskLevel;
}

export interface KYCDocument {
  id: string;
  type: 'passport' | 'driver_license' | 'national_id' | 'proof_of_address';
  status: 'pending' | 'approved' | 'rejected';
  uploadedAt: Date;
  url: string;
  expiryDate?: Date;
}

export interface TransactionMonitoring {
  transactionId: string;
  userId: string;
  amount: number;
  currency: string;
  type: string;
  timestamp: Date;
  riskScore: number;
  flags: string[];
  status: 'cleared' | 'flagged' | 'blocked';
}

export interface ComplianceAlert {
  id: string;
  userId: string;
  type: 'high_volume' | 'suspicious_pattern' | 'sanctioned_address' | 'pep' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  createdAt: Date;
  resolvedAt?: Date;
  status: 'open' | 'investigating' | 'resolved' | 'false_positive';
}

class KYCAMLService {
  // Sanctioned countries (simplified)
  private sanctionedCountries = [
    'KP', 'IR', 'SY', 'CU'  // North Korea, Iran, Syria, Cuba
  ];

  // Transaction thresholds for monitoring
  private thresholds = {
    dailyLimit: 10000,      // $10k daily
    singleTransaction: 5000, // $5k per transaction
    monthlyVolume: 50000    // $50k monthly
  };

  /**
   * Verify KYC status
   */
  async verifyKYC(data: Partial<KYCData>): Promise<{
    status: KYCStatus;
    riskLevel: RiskLevel;
    issues: string[];
  }> {
    const issues: string[] = [];
    let riskLevel: RiskLevel = 'low';

    // Check required fields
    if (!data.firstName || !data.lastName || !data.dateOfBirth) {
      issues.push('Missing required personal information');
      return { status: 'not_started', riskLevel: 'high', issues };
    }

    // Check age (must be 18+)
    const age = this.calculateAge(data.dateOfBirth!);
    if (age < 18) {
      issues.push('User must be 18 years or older');
      return { status: 'rejected', riskLevel: 'high', issues };
    }

    // Check sanctioned countries
    if (data.nationality && this.sanctionedCountries.includes(data.nationality)) {
      issues.push('Nationality from sanctioned country');
      riskLevel = 'critical';
      return { status: 'rejected', riskLevel, issues };
    }

    if (data.address?.country && this.sanctionedCountries.includes(data.address.country)) {
      issues.push('Address in sanctioned country');
      riskLevel = 'critical';
      return { status: 'rejected', riskLevel, issues };
    }

    // Check documents
    const hasValidDocuments = data.documents && data.documents.length > 0;
    if (!hasValidDocuments) {
      issues.push('No identification documents provided');
      return { status: 'pending', riskLevel: 'medium', issues };
    }

    // All checks passed
    return { status: 'approved', riskLevel: 'low', issues: [] };
  }

  /**
   * Monitor transaction for suspicious activity
   */
  async monitorTransaction(
    transaction: Omit<TransactionMonitoring, 'riskScore' | 'flags' | 'status'>
  ): Promise<TransactionMonitoring> {
    const flags: string[] = [];
    let riskScore = 0;

    // Check transaction amount
    if (transaction.amount > this.thresholds.singleTransaction) {
      flags.push('Large single transaction');
      riskScore += 30;
    }

    // Check for round numbers (potential structuring)
    if (transaction.amount % 1000 === 0 && transaction.amount >= 5000) {
      flags.push('Round number transaction (potential structuring)');
      riskScore += 20;
    }

    // Additional checks would include:
    // - Daily/monthly volume limits
    // - Transaction patterns
    // - Destination address screening
    // - Velocity checks

    const status = riskScore >= 70 ? 'blocked' : 
                   riskScore >= 40 ? 'flagged' : 'cleared';

    return {
      ...transaction,
      riskScore,
      flags,
      status
    };
  }

  /**
   * Create compliance alert
   */
  createAlert(
    userId: string,
    type: ComplianceAlert['type'],
    severity: ComplianceAlert['severity'],
    description: string
  ): ComplianceAlert {
    return {
      id: this.generateId(),
      userId,
      type,
      severity,
      description,
      createdAt: new Date(),
      status: 'open'
    };
  }

  /**
   * Check if address is sanctioned
   */
  async checkSanctionedAddress(address: string): Promise<{
    isSanctioned: boolean;
    reason?: string;
  }> {
    // In production, this would call OFAC or other sanctions list APIs
    const sanctionedAddresses = new Set([
      // Mock sanctioned addresses
      '0x0000000000000000000000000000000000000001'
    ]);

    const isSanctioned = sanctionedAddresses.has(address.toLowerCase());
    
    return {
      isSanctioned,
      reason: isSanctioned ? 'Address on sanctions list' : undefined
    };
  }

  /**
   * Generate SAR (Suspicious Activity Report) data
   */
  generateSAR(alerts: ComplianceAlert[]): {
    reportId: string;
    generatedAt: Date;
    totalAlerts: number;
    criticalAlerts: number;
    affectedUsers: string[];
  } {
    const criticalAlerts = alerts.filter(a => a.severity === 'critical').length;
    const affectedUsers = [...new Set(alerts.map(a => a.userId))];

    return {
      reportId: `SAR-${Date.now()}`,
      generatedAt: new Date(),
      totalAlerts: alerts.length,
      criticalAlerts,
      affectedUsers
    };
  }

  /**
   * Calculate user risk score
   */
  calculateUserRiskScore(
    kycData: KYCData,
    transactionHistory: TransactionMonitoring[]
  ): {
    score: number;
    level: RiskLevel;
    factors: string[];
  } {
    let score = 0;
    const factors: string[] = [];

    // KYC status factor
    if (kycData.status === 'rejected') {
      score += 100;
      factors.push('KYC rejected');
    } else if (kycData.status === 'pending') {
      score += 30;
      factors.push('KYC pending');
    }

    // High-risk country
    if (kycData.address.country && this.sanctionedCountries.includes(kycData.address.country)) {
      score += 80;
      factors.push('High-risk jurisdiction');
    }

    // Transaction history
    const flaggedTransactions = transactionHistory.filter(t => t.status === 'flagged').length;
    if (flaggedTransactions > 0) {
      score += flaggedTransactions * 15;
      factors.push(`${flaggedTransactions} flagged transactions`);
    }

    // Determine risk level
    let level: RiskLevel;
    if (score >= 80) level = 'critical';
    else if (score >= 50) level = 'high';
    else if (score >= 25) level = 'medium';
    else level = 'low';

    return { score, level, factors };
  }

  private calculateAge(dateOfBirth: Date): number {
    const today = new Date();
    let age = today.getFullYear() - dateOfBirth.getFullYear();
    const monthDiff = today.getMonth() - dateOfBirth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
      age--;
    }
    
    return age;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

export const kycAmlService = new KYCAMLService();
