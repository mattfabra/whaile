import { useEffect } from 'react';

interface WebVitalsMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
}

/**
 * Hook to track Web Vitals metrics
 * Monitors: CLS, FID, FCP, LCP, TTFB
 */
export function useWebVitals(onMetric?: (metric: WebVitalsMetric) => void) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Track CLS (Cumulative Layout Shift)
    const trackCLS = () => {
      let clsValue = 0;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
          }
        }
      });

      observer.observe({ type: 'layout-shift', buffered: true });

      // Report CLS after 5 seconds
      setTimeout(() => {
        const metric: WebVitalsMetric = {
          name: 'CLS',
          value: clsValue,
          rating: clsValue < 0.1 ? 'good' : clsValue < 0.25 ? 'needs-improvement' : 'poor',
        };
        onMetric?.(metric);
        console.log('📊 [Web Vitals] CLS:', metric);
      }, 5000);
    };

    // Track LCP (Largest Contentful Paint)
    const trackLCP = () => {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1] as PerformanceEntry;
        const value = lastEntry.startTime;

        const metric: WebVitalsMetric = {
          name: 'LCP',
          value,
          rating: value < 2500 ? 'good' : value < 4000 ? 'needs-improvement' : 'poor',
        };
        onMetric?.(metric);
        console.log('📊 [Web Vitals] LCP:', metric);
      });

      observer.observe({ type: 'largest-contentful-paint', buffered: true });
    };

    // Track FID (First Input Delay)
    const trackFID = () => {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries() as any[];
        const firstInput = entries[0];
        const value = firstInput.processingStart - firstInput.startTime;

        const metric: WebVitalsMetric = {
          name: 'FID',
          value,
          rating: value < 100 ? 'good' : value < 300 ? 'needs-improvement' : 'poor',
        };
        onMetric?.(metric);
        console.log('📊 [Web Vitals] FID:', metric);
      });

      observer.observe({ type: 'first-input', buffered: true });
    };

    // Track FCP (First Contentful Paint)
    const trackFCP = () => {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const entry = entries[0];
        const value = entry.startTime;

        const metric: WebVitalsMetric = {
          name: 'FCP',
          value,
          rating: value < 1800 ? 'good' : value < 3000 ? 'needs-improvement' : 'poor',
        };
        onMetric?.(metric);
        console.log('📊 [Web Vitals] FCP:', metric);
      });

      observer.observe({ type: 'paint', buffered: true });
    };

    // Track TTFB (Time to First Byte)
    const trackTTFB = () => {
      const navEntry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navEntry) {
        const value = navEntry.responseStart - navEntry.requestStart;

        const metric: WebVitalsMetric = {
          name: 'TTFB',
          value,
          rating: value < 800 ? 'good' : value < 1800 ? 'needs-improvement' : 'poor',
        };
        onMetric?.(metric);
        console.log('📊 [Web Vitals] TTFB:', metric);
      }
    };

    // Initialize all trackers
    trackCLS();
    trackLCP();
    trackFID();
    trackFCP();
    trackTTFB();
  }, [onMetric]);
}
