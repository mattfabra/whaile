import { describe, it, expect, beforeEach, vi } from 'vitest';
import { securityScanner } from '@/services/security/securityScanner';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(() => {
      const makeChainable = (): any => {
        const fn: any = vi.fn(() => makeChainable());
        fn.then = (resolve: any) => Promise.resolve({ data: [], error: null }).then(resolve);
        fn.catch = (reject: any) => Promise.resolve({ data: [], error: null }).catch(reject);
        return fn;
      };
      return {
        select: () => makeChainable(),
        insert: vi.fn(() => Promise.resolve({ data: null, error: null })),
        update: () => makeChainable(),
      };
    })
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
      expect(result.score).toBeLessThanOrEqual(100);
      expect(result.score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Vulnerability Detection', () => {
    it('should detect and categorize vulnerabilities', async () => {
      const result = await securityScanner.runFullScan(testUserId);
      result.vulnerabilities.forEach(vuln => {
        expect(vuln.id).toBeDefined();
        expect(vuln.level).toMatch(/critical|high|medium|low|info/);
        expect(vuln.title).toBeDefined();
        expect(vuln.description).toBeDefined();
      });
    });
  });

  describe('Performance', () => {
    it('should complete scan within reasonable time', async () => {
      const startTime = Date.now();
      await securityScanner.runFullScan(testUserId);
      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(10000);
    });
  });
});
