// Local GPT-OSS-120B model configuration
export const GPT_LOCAL_CONFIG = {
  apiBase: "http://localhost:8000/v1",
  apiKey: "local-key",
  model: "gpt-oss-120b"
} as const;

// Environment variable names for Supabase secrets
export const GPT_LOCAL_ENV = {
  API_BASE: "GPT_LOCAL_API_BASE",
  API_KEY: "GPT_LOCAL_API_KEY", 
  MODEL: "GPT_LOCAL_MODEL"
} as const;