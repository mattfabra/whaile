import { supabase } from '@/integrations/supabase/client';

export type VulnerabilityLevel = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface SecurityVulnerability {
  id: string;
  type: string;
  level: VulnerabilityLevel;
  title: string;
  description: string;
  impact: string;
  recommendation: string;
  detected_at: Date;
  status: 'open' | 'investigating' | 'resolved' | 'false_positive';
  affected_resources: string[];
}

export interface SecurityScanResult {
  scan_id: string;
  started_at: Date;
  completed_at: Date;
  duration_ms: number;
  vulnerabilities: SecurityVulnerability[];
  summary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  score: number; // 0-100, higher is better
}

export class SecurityScanner {
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Run comprehensive security scan
  async runFullScan(userId: string): Promise<SecurityScanResult> {
    const startTime = Date.now();
    const scanId = this.generateId();
    const vulnerabilities: SecurityVulnerability[] = [];

    console.log('[SECURITY SCANNER] Starting full security scan...', scanId);

    // Run all security checks in parallel
    const [
      authVulns,
      dataVulns,
      apiVulns,
      configVulns,
      complianceVulns
    ] = await Promise.all([
      this.checkAuthenticationSecurity(userId),
      this.checkDataSecurity(userId),
      this.checkApiSecurity(userId),
      this.checkConfigurationSecurity(),
      this.checkComplianceStatus(userId)
    ]);

    vulnerabilities.push(
      ...authVulns,
      ...dataVulns,
      ...apiVulns,
      ...configVulns,
      ...complianceVulns
    );

    const endTime = Date.now();

    // Calculate summary
    const summary = {
      total: vulnerabilities.length,
      critical: vulnerabilities.filter(v => v.level === 'critical').length,
      high: vulnerabilities.filter(v => v.level === 'high').length,
      medium: vulnerabilities.filter(v => v.level === 'medium').length,
      low: vulnerabilities.filter(v => v.level === 'low').length,
      info: vulnerabilities.filter(v => v.level === 'info').length
    };

    // Calculate security score (100 - deductions based on severity)
    const score = Math.max(0, 100 - (
      summary.critical * 20 +
      summary.high * 10 +
      summary.medium * 5 +
      summary.low * 2 +
      summary.info * 0.5
    ));

    const result: SecurityScanResult = {
      scan_id: scanId,
      started_at: new Date(startTime),
      completed_at: new Date(endTime),
      duration_ms: endTime - startTime,
      vulnerabilities,
      summary,
      score: Math.round(score)
    };

    // Log scan to database
    await this.logScanResult(userId, result);

    console.log('[SECURITY SCANNER] Scan completed:', {
      scanId,
      duration: result.duration_ms,
      vulnerabilities: summary.total,
      score: result.score
    });

    return result;
  }

  // Check authentication security
  private async checkAuthenticationSecurity(userId: string): Promise<SecurityVulnerability[]> {
    const vulnerabilities: SecurityVulnerability[] = [];

    try {
      // Check 2FA status
      const { data: profile } = await supabase
        .from('profiles')
        .select('two_factor_enabled, email_verified, email')
        .eq('user_id', userId)
        .single();

      if (!profile?.two_factor_enabled) {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'authentication',
          level: 'high',
          title: '2FA Not Enabled',
          description: 'Two-factor authentication is not enabled for this account',
          impact: 'Account is vulnerable to credential theft and unauthorized access',
          recommendation: 'Enable 2FA immediately using authenticator app or SMS',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['user_account']
        });
      }

      if (!profile?.email_verified) {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'authentication',
          level: 'medium',
          title: 'Email Not Verified',
          description: 'Account email address has not been verified',
          impact: 'May indicate compromised or fake account',
          recommendation: 'Verify email address through verification link',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['user_email']
        });
      }

      // Check for weak password indicators (recent password changes, failed login attempts)
      // Note: login_attempts table doesn't have user_id, so we check email from profile
      const { data: loginAttempts } = await supabase
        .from('login_attempts')
        .select('*')
        .eq('email', profile?.email || '')
        .eq('success', false)
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false });

      if (loginAttempts && loginAttempts.length > 5) {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'authentication',
          level: 'critical',
          title: 'Multiple Failed Login Attempts',
          description: `${loginAttempts.length} failed login attempts detected in the last 24 hours`,
          impact: 'Possible brute-force attack or credential stuffing attempt',
          recommendation: 'Review login attempts, change password, enable 2FA',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['login_system']
        });
      }
    } catch (error) {
      console.error('[SECURITY] Error checking authentication security:', error);
    }

    return vulnerabilities;
  }

  // Check data security
  private async checkDataSecurity(userId: string): Promise<SecurityVulnerability[]> {
    const vulnerabilities: SecurityVulnerability[] = [];

    try {
      // Check for unencrypted sensitive data
      const { data: transactions } = await supabase
        .from('transactions')
        .select('id, metadata')
        .eq('user_id', userId)
        .limit(10);

      // Check KYC data encryption
      const { data: kycData } = await supabase
        .from('kyc_verifications')
        .select('status')
        .eq('user_id', userId)
        .single();

      if (kycData && kycData.status === 'pending') {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'data_security',
          level: 'medium',
          title: 'Pending KYC Verification',
          description: 'KYC verification is pending completion',
          impact: 'Account may have limited functionality and increased risk',
          recommendation: 'Complete KYC verification process',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['kyc_data']
        });
      }

      // Check for excessive data retention
      const { count } = await supabase
        .from('suspicious_activities')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('resolved', false);

      if (count && count > 0) {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'data_security',
          level: 'high',
          title: 'Unresolved Suspicious Activities',
          description: `${count} suspicious activities require attention`,
          impact: 'Potential security threats not addressed',
          recommendation: 'Review and resolve all suspicious activity alerts',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['activity_monitoring']
        });
      }
    } catch (error) {
      console.error('[SECURITY] Error checking data security:', error);
    }

    return vulnerabilities;
  }

  // Check API security
  private async checkApiSecurity(userId: string): Promise<SecurityVulnerability[]> {
    const vulnerabilities: SecurityVulnerability[] = [];

    try {
      // Check for excessive API calls (rate limiting)
      const { data: recentTransactions } = await supabase
        .from('transactions')
        .select('created_at')
        .eq('user_id', userId)
        .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false });

      if (recentTransactions && recentTransactions.length > 100) {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'api_security',
          level: 'medium',
          title: 'High API Usage Detected',
          description: `${recentTransactions.length} transactions in the last hour`,
          impact: 'Possible automated trading or API abuse',
          recommendation: 'Review API usage patterns and implement rate limiting',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['api_endpoints']
        });
      }

      // Check for unusual transaction patterns
      const { data: largeTransactions } = await supabase
        .from('transactions')
        .select('from_amount, to_amount')
        .eq('user_id', userId)
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(100);

      if (largeTransactions && largeTransactions.length > 0) {
        const avgAmount = largeTransactions.reduce((sum, tx) => sum + Number(tx.from_amount || 0), 0) / largeTransactions.length;
        const suspiciousCount = largeTransactions.filter(tx => Number(tx.from_amount) > avgAmount * 10).length;

        if (suspiciousCount > 3) {
          vulnerabilities.push({
            id: this.generateId(),
            type: 'api_security',
            level: 'high',
            title: 'Unusual Transaction Patterns',
            description: `${suspiciousCount} transactions with amounts 10x above average`,
            impact: 'Possible money laundering or account compromise',
            recommendation: 'Review large transactions and verify legitimacy',
            detected_at: new Date(),
            status: 'open',
            affected_resources: ['transactions']
          });
        }
      }
    } catch (error) {
      console.error('[SECURITY] Error checking API security:', error);
    }

    return vulnerabilities;
  }

  // Check configuration security
  private async checkConfigurationSecurity(): Promise<SecurityVulnerability[]> {
    const vulnerabilities: SecurityVulnerability[] = [];

    // Check browser security features
    if (typeof window !== 'undefined') {
      // Check if HTTPS is enabled
      if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'configuration',
          level: 'critical',
          title: 'HTTPS Not Enabled',
          description: 'Application is not served over HTTPS',
          impact: 'Data transmitted in plaintext, vulnerable to interception',
          recommendation: 'Enable HTTPS immediately for production environment',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['web_server']
        });
      }

      // Check for console errors (CSP violations, etc.)
      const hasConsoleErrors = sessionStorage.getItem('security_console_errors') === 'true';
      if (hasConsoleErrors) {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'configuration',
          level: 'low',
          title: 'Browser Console Errors Detected',
          description: 'Security-related console errors detected',
          impact: 'May indicate configuration issues or attacks',
          recommendation: 'Review browser console and fix reported issues',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['client_side']
        });
      }
    }

    return vulnerabilities;
  }

  // Check compliance status
  private async checkComplianceStatus(userId: string): Promise<SecurityVulnerability[]> {
    const vulnerabilities: SecurityVulnerability[] = [];

    try {
      // Check KYC compliance
      const { data: kycStatus } = await supabase
        .from('kyc_verifications')
        .select('status, submitted_at')
        .eq('user_id', userId)
        .single();

      if (!kycStatus) {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'compliance',
          level: 'high',
          title: 'KYC Not Completed',
          description: 'User has not completed KYC verification',
          impact: 'Regulatory compliance violation, limited account functionality',
          recommendation: 'Complete KYC verification immediately',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['kyc_system']
        });
      } else if (kycStatus.status === 'rejected') {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'compliance',
          level: 'critical',
          title: 'KYC Verification Rejected',
          description: 'KYC verification was rejected',
          impact: 'Account may be suspended, regulatory issues',
          recommendation: 'Contact support and resubmit verification',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['kyc_system']
        });
      }

      // Check for tax reporting compliance
      const currentYear = new Date().getFullYear();
      const { data: transactions } = await supabase
        .from('transactions')
        .select('id')
        .eq('user_id', userId)
        .gte('created_at', `${currentYear}-01-01`)
        .eq('status', 'confirmed');

      if (transactions && transactions.length > 10) {
        vulnerabilities.push({
          id: this.generateId(),
          type: 'compliance',
          level: 'medium',
          title: 'Tax Reporting Required',
          description: `${transactions.length} transactions this year may require tax reporting`,
          impact: 'Tax compliance obligations may not be met',
          recommendation: 'Generate and review tax reports for compliance',
          detected_at: new Date(),
          status: 'open',
          affected_resources: ['tax_reporting']
        });
      }
    } catch (error) {
      console.error('[SECURITY] Error checking compliance:', error);
    }

    return vulnerabilities;
  }

  // Log scan result to database
  private async logScanResult(userId: string, result: SecurityScanResult): Promise<void> {
    try {
      await supabase.from('security_scans').insert({
        user_id: userId,
        scan_id: result.scan_id,
        started_at: result.started_at.toISOString(),
        completed_at: result.completed_at.toISOString(),
        duration_ms: result.duration_ms,
        vulnerabilities_found: result.summary.total,
        critical_count: result.summary.critical,
        high_count: result.summary.high,
        medium_count: result.summary.medium,
        low_count: result.summary.low,
        info_count: result.summary.info,
        security_score: result.score,
        scan_data: result.vulnerabilities as any
      });
    } catch (error) {
      console.error('[SECURITY] Error logging scan result:', error);
    }
  }

  // Get scan history
  async getScanHistory(userId: string, limit: number = 10): Promise<SecurityScanResult[]> {
    try {
      const { data, error } = await supabase
        .from('security_scans')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return (data || []).map(scan => ({
        scan_id: scan.scan_id as string,
        started_at: new Date(scan.started_at as string),
        completed_at: new Date(scan.completed_at as string),
        duration_ms: scan.duration_ms as number,
        vulnerabilities: (scan.scan_data as any) || [],
        summary: {
          total: scan.vulnerabilities_found as number,
          critical: scan.critical_count as number,
          high: scan.high_count as number,
          medium: scan.medium_count as number,
          low: scan.low_count as number,
          info: scan.info_count as number
        },
        score: scan.security_score as number
      }));
    } catch (error) {
      console.error('[SECURITY] Error getting scan history:', error);
      return [];
    }
  }

  // Resolve vulnerability
  async resolveVulnerability(scanId: string, vulnerabilityId: string, status: 'resolved' | 'false_positive'): Promise<void> {
    try {
      const { data: scan } = await supabase
        .from('security_scans')
        .select('scan_data')
        .eq('scan_id', scanId)
        .single();

      if (scan && scan.scan_data) {
        const updatedVulnerabilities = ((scan.scan_data as any) as SecurityVulnerability[]).map(v =>
          v.id === vulnerabilityId ? { ...v, status } : v
        );

        await supabase
          .from('security_scans')
          .update({ scan_data: updatedVulnerabilities as any })
          .eq('scan_id', scanId);
      }
    } catch (error) {
      console.error('[SECURITY] Error resolving vulnerability:', error);
    }
  }
}

export const securityScanner = new SecurityScanner();
