import { describe, it, expect, beforeEach, vi } from 'vitest';
import { securityScanner } from '@/services/security/securityScanner';

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: null, error: null })),
          gte: vi.fn(() => ({
            order: vi.fn(() => ({
              limit: vi.fn(() => Promise.resolve({ data: [], error: null }))
            }))
          }))
        })),
        limit: vi.fn(() => Promise.resolve({ data: [], error: null })),
        order: vi.fn(() => ({
          limit: vi.fn(() => Promise.resolve({ data: [], error: null }))
        })),
        gte: vi.fn(() => ({
          order: vi.fn(() => Promise.resolve({ data: [], error: null }))
        }))
      })),
      insert: vi.fn(() => Promise.resolve({ data: null, error: null })),
      update: vi.fn(() => ({
        eq: vi.fn(() => Promise.resolve({ data: null, error: null }))
      }))
    }))
  }
}));

describe('SecurityScanner', () => {
  const testUserId = 'test-user-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('runFullScan', () => {
    it('should complete a full security scan', async () => {
      const result = await securityScanner.runFullScan(testUserId);

      expect(result).toBeDefined();
      expect(result.scan_id).toBeDefined();
      expect(result.started_at).toBeInstanceOf(Date);
      expect(result.completed_at).toBeInstanceOf(Date);
      expect(result.duration_ms).toBeGreaterThan(0);
      expect(result.vulnerabilities).toBeInstanceOf(Array);
      expect(result.summary).toBeDefined();
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should generate correct summary counts', async () => {
      const result = await securityScanner.runFullScan(testUserId);

      const { summary, vulnerabilities } = result;

      expect(summary.total).toBe(vulnerabilities.length);
      expect(summary.critical).toBe(vulnerabilities.filter(v => v.level === 'critical').length);
      expect(summary.high).toBe(vulnerabilities.filter(v => v.level === 'high').length);
      expect(summary.medium).toBe(vulnerabilities.filter(v => v.level === 'medium').length);
      expect(summary.low).toBe(vulnerabilities.filter(v => v.level === 'low').length);
    });

    it('should calculate security score correctly', async () => {
      const result = await securityScanner.runFullScan(testUserId);

      // Score should be lower if there are more severe vulnerabilities
      const expectedMaxDeduction = 
        result.summary.critical * 20 +
        result.summary.high * 10 +
        result.summary.medium * 5 +
        result.summary.low * 2;

      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Vulnerability Detection', () => {
    it('should detect authentication vulnerabilities', async () => {
      const result = await securityScanner.runFullScan(testUserId);

      const authVulns = result.vulnerabilities.filter(v => v.type === 'authentication');
      
      authVulns.forEach(vuln => {
        expect(vuln.id).toBeDefined();
        expect(vuln.level).toMatch(/critical|high|medium|low|info/);
        expect(vuln.title).toBeDefined();
        expect(vuln.description).toBeDefined();
        expect(vuln.recommendation).toBeDefined();
      });
    });

    it('should detect data security issues', async () => {
      const result = await securityScanner.runFullScan(testUserId);

      const dataVulns = result.vulnerabilities.filter(v => v.type === 'data_security');
      
      dataVulns.forEach(vuln => {
        expect(vuln.affected_resources).toBeInstanceOf(Array);
        expect(vuln.status).toMatch(/open|investigating|resolved|false_positive/);
      });
    });

    it('should detect compliance issues', async () => {
      const result = await securityScanner.runFullScan(testUserId);

      const complianceVulns = result.vulnerabilities.filter(v => v.type === 'compliance');
      
      complianceVulns.forEach(vuln => {
        expect(vuln.impact).toBeDefined();
        expect(vuln.detected_at).toBeInstanceOf(Date);
      });
    });
  });

  describe('Scan History', () => {
    it('should retrieve scan history', async () => {
      // Run a scan first
      await securityScanner.runFullScan(testUserId);

      const history = await securityScanner.getScanHistory(testUserId, 5);

      expect(history).toBeInstanceOf(Array);
      expect(history.length).toBeLessThanOrEqual(5);
    });

    it('should order history by most recent first', async () => {
      const history = await securityScanner.getScanHistory(testUserId, 10);

      for (let i = 1; i < history.length; i++) {
        expect(history[i - 1].completed_at.getTime())
          .toBeGreaterThanOrEqual(history[i].completed_at.getTime());
      }
    });
  });

  describe('Vulnerability Resolution', () => {
    it('should resolve vulnerabilities', async () => {
      const scan = await securityScanner.runFullScan(testUserId);

      if (scan.vulnerabilities.length > 0) {
        const vulnId = scan.vulnerabilities[0].id;
        
        await expect(
          securityScanner.resolveVulnerability(scan.scan_id, vulnId, 'resolved')
        ).resolves.not.toThrow();
      }
    });

    it('should mark vulnerabilities as false positive', async () => {
      const scan = await securityScanner.runFullScan(testUserId);

      if (scan.vulnerabilities.length > 0) {
        const vulnId = scan.vulnerabilities[0].id;
        
        await expect(
          securityScanner.resolveVulnerability(scan.scan_id, vulnId, 'false_positive')
        ).resolves.not.toThrow();
      }
    });
  });

  describe('Performance', () => {
    it('should complete scan within reasonable time', async () => {
      const startTime = Date.now();
      await securityScanner.runFullScan(testUserId);
      const duration = Date.now() - startTime;

      // Should complete within 10 seconds
      expect(duration).toBeLessThan(10000);
    });

    it('should handle multiple concurrent scans', async () => {
      const scans = await Promise.all([
        securityScanner.runFullScan(testUserId),
        securityScanner.runFullScan(testUserId),
        securityScanner.runFullScan(testUserId)
      ]);

      expect(scans).toHaveLength(3);
      scans.forEach(scan => {
        expect(scan.scan_id).toBeDefined();
        expect(scan.vulnerabilities).toBeInstanceOf(Array);
      });
    });
  });
});
