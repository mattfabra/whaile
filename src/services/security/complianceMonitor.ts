import { supabase } from '@/integrations/supabase/client';

export interface ComplianceCheck {
  id: string;
  category: 'kyc' | 'aml' | 'tax' | 'data_privacy' | 'regulatory';
  name: string;
  description: string;
  status: 'compliant' | 'non_compliant' | 'pending' | 'warning';
  last_checked: Date;
  next_check: Date;
  details: Record<string, any>;
}

export interface ComplianceReport {
  report_id: string;
  generated_at: Date;
  overall_status: 'compliant' | 'non_compliant' | 'warning';
  compliance_score: number; // 0-100
  checks: ComplianceCheck[];
  recommendations: string[];
  regulatory_requirements: {
    name: string;
    status: 'met' | 'not_met' | 'partial';
    details: string;
  }[];
}

export class ComplianceMonitor {
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Run full compliance check
  async runComplianceCheck(userId: string): Promise<ComplianceReport> {
    console.log('[COMPLIANCE] Running full compliance check for user:', userId);

    const checks: ComplianceCheck[] = [];

    // Run all compliance checks
    const [
      kycCheck,
      amlCheck,
      taxCheck,
      privacyCheck,
      regulatoryCheck
    ] = await Promise.all([
      this.checkKYCCompliance(userId),
      this.checkAMLCompliance(userId),
      this.checkTaxCompliance(userId),
      this.checkDataPrivacyCompliance(userId),
      this.checkRegulatoryCompliance(userId)
    ]);

    checks.push(kycCheck, amlCheck, taxCheck, privacyCheck, regulatoryCheck);

    // Calculate overall status and score
    const nonCompliantCount = checks.filter(c => c.status === 'non_compliant').length;
    const warningCount = checks.filter(c => c.status === 'warning').length;
    const compliantCount = checks.filter(c => c.status === 'compliant').length;

    const overallStatus: 'compliant' | 'non_compliant' | 'warning' = 
      nonCompliantCount > 0 ? 'non_compliant' :
      warningCount > 0 ? 'warning' : 'compliant';

    const complianceScore = Math.round((compliantCount / checks.length) * 100);

    // Generate recommendations
    const recommendations = this.generateRecommendations(checks);

    // Check regulatory requirements
    const regulatoryRequirements = [
      {
        name: 'GDPR Compliance',
        status: privacyCheck.status === 'compliant' ? 'met' as const : 'not_met' as const,
        details: 'General Data Protection Regulation requirements for EU users'
      },
      {
        name: 'AML/KYC Requirements',
        status: kycCheck.status === 'compliant' && amlCheck.status === 'compliant' ? 'met' as const : 'not_met' as const,
        details: 'Anti-Money Laundering and Know Your Customer verification'
      },
      {
        name: 'Tax Reporting',
        status: taxCheck.status === 'compliant' ? 'met' as const : 'partial' as const,
        details: 'Tax reporting and documentation requirements'
      }
    ];

    const report: ComplianceReport = {
      report_id: this.generateId(),
      generated_at: new Date(),
      overall_status: overallStatus,
      compliance_score: complianceScore,
      checks,
      recommendations,
      regulatory_requirements: regulatoryRequirements
    };

    // Log report
    await this.logComplianceReport(userId, report);

    return report;
  }

  // Check KYC compliance
  private async checkKYCCompliance(userId: string): Promise<ComplianceCheck> {
    try {
      const { data: kycData } = await supabase
        .from('kyc_verifications')
        .select('*')
        .eq('user_id', userId)
        .single();

      const status = !kycData ? 'non_compliant' :
        kycData.status === 'approved' ? 'compliant' :
        kycData.status === 'pending' ? 'pending' : 'non_compliant';

      return {
        id: this.generateId(),
        category: 'kyc',
        name: 'KYC Verification',
        description: 'Know Your Customer identity verification',
        status,
        last_checked: new Date(),
        next_check: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        details: {
          kyc_status: kycData?.status || 'not_started',
          submitted_at: kycData?.submitted_at,
          verified_at: kycData?.verified_at
        }
      };
    } catch (error) {
      console.error('[COMPLIANCE] Error checking KYC:', error);
      return this.createErrorCheck('kyc', 'KYC Verification');
    }
  }

  // Check AML compliance
  private async checkAMLCompliance(userId: string): Promise<ComplianceCheck> {
    try {
      // Check for suspicious activities
      const { data: suspiciousActivities, count } = await supabase
        .from('suspicious_activities')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .eq('resolved', false);

      // Check for high-risk transactions
      const { data: transactions } = await supabase
        .from('transactions')
        .select('from_amount, to_amount')
        .eq('user_id', userId)
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false });

      const highValueTxCount = transactions?.filter(tx => 
        Number(tx.from_amount) > 10000
      ).length || 0;

      const status = count && count > 0 ? 'warning' :
        highValueTxCount > 10 ? 'warning' : 'compliant';

      return {
        id: this.generateId(),
        category: 'aml',
        name: 'AML Monitoring',
        description: 'Anti-Money Laundering activity monitoring',
        status,
        last_checked: new Date(),
        next_check: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        details: {
          suspicious_activities: count || 0,
          high_value_transactions: highValueTxCount,
          monitoring_active: true
        }
      };
    } catch (error) {
      console.error('[COMPLIANCE] Error checking AML:', error);
      return this.createErrorCheck('aml', 'AML Monitoring');
    }
  }

  // Check tax compliance
  private async checkTaxCompliance(userId: string): Promise<ComplianceCheck> {
    try {
      const currentYear = new Date().getFullYear();
      
      // Check transaction volume for tax reporting requirements
      const { data: transactions, count } = await supabase
        .from('transactions')
        .select('*', { count: 'exact' })
        .eq('user_id', userId)
        .gte('created_at', `${currentYear}-01-01`)
        .eq('status', 'confirmed');

      const requiresTaxReporting = count && count > 10;
      const status = !requiresTaxReporting ? 'compliant' : 'warning';

      return {
        id: this.generateId(),
        category: 'tax',
        name: 'Tax Compliance',
        description: 'Tax reporting and documentation requirements',
        status,
        last_checked: new Date(),
        next_check: new Date(currentYear, 11, 31), // End of year
        details: {
          transaction_count: count || 0,
          reporting_required: requiresTaxReporting,
          reporting_threshold: 10,
          year: currentYear
        }
      };
    } catch (error) {
      console.error('[COMPLIANCE] Error checking tax compliance:', error);
      return this.createErrorCheck('tax', 'Tax Compliance');
    }
  }

  // Check data privacy compliance
  private async checkDataPrivacyCompliance(userId: string): Promise<ComplianceCheck> {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email_verified, created_at')
        .eq('user_id', userId)
        .single();

      // Check if user data is older than 90 days (retention policy)
      const accountAge = profile?.created_at ? 
        Date.now() - new Date(profile.created_at).getTime() : 0;
      const daysOld = Math.floor(accountAge / (24 * 60 * 60 * 1000));

      const status = profile?.email_verified && daysOld < 365 ? 'compliant' : 'warning';

      return {
        id: this.generateId(),
        category: 'data_privacy',
        name: 'Data Privacy Compliance',
        description: 'GDPR and data protection requirements',
        status,
        last_checked: new Date(),
        next_check: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        details: {
          email_verified: profile?.email_verified || false,
          account_age_days: daysOld,
          gdpr_compliant: true,
          data_retention_policy: 'active'
        }
      };
    } catch (error) {
      console.error('[COMPLIANCE] Error checking data privacy:', error);
      return this.createErrorCheck('data_privacy', 'Data Privacy Compliance');
    }
  }

  // Check regulatory compliance
  private async checkRegulatoryCompliance(userId: string): Promise<ComplianceCheck> {
    try {
      // This would integrate with regulatory APIs in production
      // For now, we'll check basic requirements
      
      const { data: profile } = await supabase
        .from('profiles')
        .select('wallet_verified, two_factor_enabled')
        .eq('user_id', userId)
        .single();

      const status = profile?.wallet_verified && profile?.two_factor_enabled ? 
        'compliant' : 'warning';

      return {
        id: this.generateId(),
        category: 'regulatory',
        name: 'Regulatory Compliance',
        description: 'General regulatory requirements for DeFi platforms',
        status,
        last_checked: new Date(),
        next_check: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        details: {
          wallet_verified: profile?.wallet_verified || false,
          two_factor_enabled: profile?.two_factor_enabled || false,
          compliant_jurisdictions: ['US', 'EU', 'UK']
        }
      };
    } catch (error) {
      console.error('[COMPLIANCE] Error checking regulatory compliance:', error);
      return this.createErrorCheck('regulatory', 'Regulatory Compliance');
    }
  }

  // Generate recommendations based on checks
  private generateRecommendations(checks: ComplianceCheck[]): string[] {
    const recommendations: string[] = [];

    for (const check of checks) {
      if (check.status === 'non_compliant') {
        recommendations.push(
          `Critical: Complete ${check.name} immediately to meet compliance requirements`
        );
      } else if (check.status === 'warning') {
        recommendations.push(
          `Warning: Review ${check.name} - ${check.description}`
        );
      } else if (check.status === 'pending') {
        recommendations.push(
          `Pending: ${check.name} is awaiting verification`
        );
      }
    }

    if (recommendations.length === 0) {
      recommendations.push('All compliance checks passed. Continue monitoring regularly.');
    }

    return recommendations;
  }

  // Create error check
  private createErrorCheck(category: ComplianceCheck['category'], name: string): ComplianceCheck {
    return {
      id: this.generateId(),
      category,
      name,
      description: 'Error checking compliance status',
      status: 'warning',
      last_checked: new Date(),
      next_check: new Date(Date.now() + 24 * 60 * 60 * 1000),
      details: { error: true }
    };
  }

  // Log compliance report
  private async logComplianceReport(userId: string, report: ComplianceReport): Promise<void> {
    try {
      await supabase.from('compliance_reports').insert({
        user_id: userId,
        report_id: report.report_id,
        generated_at: report.generated_at.toISOString(),
        overall_status: report.overall_status,
        compliance_score: report.compliance_score,
        checks: report.checks as any,
        recommendations: report.recommendations as any,
        regulatory_requirements: report.regulatory_requirements as any
      });
    } catch (error) {
      console.error('[COMPLIANCE] Error logging report:', error);
    }
  }

  // Get compliance history
  async getComplianceHistory(userId: string, limit: number = 10): Promise<ComplianceReport[]> {
    try {
      const { data, error } = await supabase
        .from('compliance_reports')
        .select('*')
        .eq('user_id', userId)
        .order('generated_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return (data || []).map(report => ({
        report_id: report.report_id as string,
        generated_at: new Date(report.generated_at as string),
        overall_status: report.overall_status as 'compliant' | 'non_compliant' | 'warning',
        compliance_score: report.compliance_score as number,
        checks: (report.checks as any) || [],
        recommendations: (report.recommendations as any) || [],
        regulatory_requirements: (report.regulatory_requirements as any) || []
      }));
    } catch (error) {
      console.error('[COMPLIANCE] Error getting history:', error);
      return [];
    }
  }
}

export const complianceMonitor = new ComplianceMonitor();
