import { analyticsService } from './analyticsService';

class PerformanceMonitor {
  private metrics: Map<string, number> = new Map();

  startMeasure(label: string) {
    this.metrics.set(label, performance.now());
  }

  endMeasure(label: string, context?: string) {
    const startTime = this.metrics.get(label);
    if (startTime) {
      const duration = performance.now() - startTime;
      console.log(`[Performance] ${label}: ${duration.toFixed(2)}ms`);
      
      // Track if slow
      if (duration > 1000) {
        console.warn(`[Performance] Slow operation detected: ${label} took ${duration.toFixed(2)}ms`);
        analyticsService.trackPerformance(label, duration, context);
      }
      
      this.metrics.delete(label);
      return duration;
    }
    return 0;
  }

  measureAsync<T>(label: string, fn: () => Promise<T>, context?: string): Promise<T> {
    this.startMeasure(label);
    return fn().finally(() => {
      this.endMeasure(label, context);
    });
  }

  measureSync<T>(label: string, fn: () => T, context?: string): T {
    this.startMeasure(label);
    try {
      return fn();
    } finally {
      this.endMeasure(label, context);
    }
  }

  // Monitor component render times
  logComponentRender(componentName: string, renderTime: number) {
    if (renderTime > 50) { // Log if render takes more than 50ms
      console.warn(`[Performance] ${componentName} render took ${renderTime.toFixed(2)}ms`);
      analyticsService.trackPerformance(`${componentName}_render`, renderTime, 'component');
    }
  }

  // Monitor network requests
  monitorNetworkRequest(url: string, duration: number, success: boolean) {
    if (duration > 3000) { // Log if request takes more than 3s
      console.warn(`[Performance] Slow network request: ${url} took ${duration.toFixed(2)}ms`);
      analyticsService.trackPerformance('network_request', duration, url);
    }

    if (!success) {
      analyticsService.trackError(`Network request failed: ${url}`, undefined, 'network');
    }
  }

  // Get Web Vitals
  getWebVitals() {
    if ('performance' in window && 'getEntriesByType' in performance) {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      return {
        dns: navigation.domainLookupEnd - navigation.domainLookupStart,
        tcp: navigation.connectEnd - navigation.connectStart,
        request: navigation.responseStart - navigation.requestStart,
        response: navigation.responseEnd - navigation.responseStart,
        domParsing: navigation.domInteractive - navigation.responseEnd,
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        load: navigation.loadEventEnd - navigation.loadEventStart,
        totalTime: navigation.loadEventEnd - navigation.fetchStart
      };
    }
    return null;
  }

  // Log Web Vitals
  logWebVitals() {
    const vitals = this.getWebVitals();
    if (vitals) {
      console.log('[Performance] Web Vitals:', vitals);
      
      // Track total page load time
      if (vitals.totalTime > 5000) {
        analyticsService.trackPerformance('page_load', vitals.totalTime, 'web_vitals');
      }
    }
  }
}

export const performanceMonitor = new PerformanceMonitor();

// Log web vitals on page load
if (typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    setTimeout(() => {
      performanceMonitor.logWebVitals();
    }, 0);
  });
}
