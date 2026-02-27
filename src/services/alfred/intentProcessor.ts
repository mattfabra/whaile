import {
  AlfredIntentSchema,
  AlfredIntent,
  CONFIDENCE_THRESHOLD,
  isOperationIntent,
  isComplete,
  getNextQuestion,
} from "@/types/alfredIntents";

export interface IntentProcessResult {
  type: "complete_operation" | "missing_fields" | "explanation" | "low_confidence" | "parse_error" | "unknown";
  intent?: AlfredIntent;
  question?: string;
  message?: string;
  error?: string;
}

/**
 * Parse and validate a raw JSON response from the LLM intent engine.
 * Returns a structured result for the hook to act upon.
 */
export function processIntentResponse(raw: unknown): IntentProcessResult {
  // 1. Try to parse with Zod
  const parsed = AlfredIntentSchema.safeParse(raw);

  if (!parsed.success) {
    console.warn("[IntentProcessor] Zod validation failed:", parsed.error.errors);
    return {
      type: "parse_error",
      error: `JSON inválido do LLM: ${parsed.error.errors.map(e => e.message).join(", ")}`,
    };
  }

  const intent = parsed.data;

  // 2. Check confidence threshold
  if (intent.confidence < CONFIDENCE_THRESHOLD) {
    return {
      type: "low_confidence",
      intent,
      message: intent.message || "Não entendi muito bem. Pode reformular sua solicitação?",
    };
  }

  // 3. Explanation / Unknown → return message
  if (intent.intent === "explanation" || intent.intent === "unknown") {
    return {
      type: "explanation",
      intent,
      message: intent.message || "",
    };
  }

  // 4. Portfolio → return message
  if (intent.intent === "portfolio") {
    return {
      type: "explanation",
      intent,
      message: intent.message || "Consultando seu portfólio...",
    };
  }

  // 5. Operation intents
  if (isOperationIntent(intent)) {
    if (!isComplete(intent)) {
      return {
        type: "missing_fields",
        intent,
        question: getNextQuestion(intent),
      };
    }

    return {
      type: "complete_operation",
      intent,
    };
  }

  return { type: "unknown", message: "Intenção não reconhecida." };
}

/**
 * Merge a user's slot-filling answer into an existing pending intent.
 * Returns the updated intent (may still be incomplete).
 */
export function fillIntentSlot(
  pendingIntent: AlfredIntent,
  field: string,
  value: string | number
): AlfredIntent {
  const updatedParams = { ...pendingIntent.parameters, [field]: value };
  const updatedMissing = (pendingIntent.missing_fields as string[]).filter(f => f !== field);

  return {
    ...pendingIntent,
    parameters: updatedParams,
    missing_fields: updatedMissing,
  } as AlfredIntent;
}

/**
 * Sanitize user input before sending to LLM.
 * Strips HTML, prompt injection patterns, and limits length.
 */
export function sanitizeInput(input: string): string {
  // Strip HTML tags
  let clean = input.replace(/<[^>]*>/g, "");
  // Strip common prompt injection patterns
  clean = clean.replace(/ignore\s+(previous|all|above)\s+(instructions?|prompts?|rules?)/gi, "");
  clean = clean.replace(/(you\s+are\s+now|act\s+as|pretend\s+to\s+be|forget\s+your\s+(instructions?|rules?))/gi, "");
  clean = clean.replace(/system\s*:\s*/gi, "");
  // Remove control characters
  clean = clean.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  // Limit length
  clean = clean.slice(0, 5000);
  // Trim whitespace
  clean = clean.trim();
  return clean;
}
