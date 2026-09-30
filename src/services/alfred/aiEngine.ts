// Flag de motor de IA do chat Whaile.
// Padrão: "openai" (motor atual, intocado). "claude" ativa o motor
// experimental paralelo (alfred-claude-chat, operações em dry-run).

export type AiEngine = "openai" | "claude";

const STORAGE_KEY = "whaile:ai-engine";
const EVENT = "whaile:ai-engine-changed";

export function getAiEngine(): AiEngine {
  if (typeof window === "undefined") return "openai";
  return window.localStorage.getItem(STORAGE_KEY) === "claude" ? "claude" : "openai";
}

export function setAiEngine(engine: AiEngine): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, engine);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { engine } }));
}

export const AI_ENGINE_EVENT = EVENT;
