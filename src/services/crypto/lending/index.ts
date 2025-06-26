
// Export all lending functionality from a single entry point
export * from "./constants";
export * from "./storage";
export * from "./calculations";
export * from "./operations";
export * from "./interestUpdates";
export * from "./validation";

// Export new consolidated system
export * from "./core/consolidatedOperations";
export * from "./validation/systemIntegrity";

// Export enhanced system health functions
export { 
  performEnhancedHealthCheck, 
  cleanupSystemHealth,
  systemHealthCheck // Legacy compatibility
} from "./validation/systemHealth";
