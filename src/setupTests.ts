
// This file is automatically loaded by Jest before running tests
// Add any global configuration or polyfills needed for testing here

// React hooks testing library needs this in the newest version
global.IS_REACT_ACT_ENVIRONMENT = true;

// Make sure window is defined for DOM-based tests
if (typeof window === 'undefined') {
  global.window = {} as any;
}
