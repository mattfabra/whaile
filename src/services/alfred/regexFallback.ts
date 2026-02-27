/**
 * Regex-based intent detection — FALLBACK ONLY.
 * Used when LLM intent engine fails (timeout, invalid JSON, network error).
 */
import { resolveTokenFromText } from "@/services/alfred/tokenNormalization";
import type { AlfredIntent } from "@/types/alfredIntents";

export function detectIntentViaRegex(text: string): AlfredIntent | null {
  const lower = text.toLowerCase();

  // ── Swap ──
  const swapMatch = text.match(
    /\b(?:swap|trocar|converter|swapar|permutar)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)\s+(?:para|to|em)\s+(\w+)/i
  );
  if (swapMatch) {
    const amount = parseFloat(swapMatch[1].replace(",", "."));
    const tokenIn = resolveTokenFromText(swapMatch[2]);
    const tokenOut = resolveTokenFromText(swapMatch[3]);
    if (tokenIn.type === "exact" && tokenOut.type === "exact" && amount > 0) {
      return {
        intent: "swap",
        confidence: 0.85,
        parameters: { amount, token_in: tokenIn.symbol, token_out: tokenOut.symbol },
        missing_fields: [],
      };
    }
  }

  // Swap without amount
  const swapNoAmount = text.match(
    /\b(?:swap|trocar|converter)\s+(\w+)\s+(?:para|to|em)\s+(\w+)/i
  );
  if (swapNoAmount) {
    const tokenIn = resolveTokenFromText(swapNoAmount[1]);
    const tokenOut = resolveTokenFromText(swapNoAmount[2]);
    if (tokenIn.type === "exact" && tokenOut.type === "exact") {
      return {
        intent: "swap",
        confidence: 0.80,
        parameters: { token_in: tokenIn.symbol, token_out: tokenOut.symbol },
        missing_fields: ["amount"],
      };
    }
  }

  // ── Staking ──
  const stakingMatch = text.match(
    /\b(?:staking|stak|apostar|bloquear)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)(?:\s+por\s+(\d+)\s+dias?)?/i
  );
  if (stakingMatch) {
    const amount = parseFloat(stakingMatch[1].replace(",", "."));
    const token = resolveTokenFromText(stakingMatch[2]);
    const lockDays = stakingMatch[3] ? parseInt(stakingMatch[3]) : undefined;
    if (token.type === "exact" && amount > 0) {
      const missing: Array<"amount" | "token" | "lock_days"> = [];
      if (!lockDays) missing.push("lock_days");
      return {
        intent: "staking",
        confidence: 0.85,
        parameters: { amount, token: token.symbol, lock_days: lockDays },
        missing_fields: missing,
      };
    }
  }

  // ── Lending ──
  const lendMatch = text.match(
    /\b(?:emprestar|lend|fornecer\s+liquidez)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)/i
  );
  if (lendMatch) {
    const amount = parseFloat(lendMatch[1].replace(",", "."));
    const token = resolveTokenFromText(lendMatch[2]);
    if (token.type === "exact" && amount > 0) {
      return {
        intent: "lending",
        confidence: 0.85,
        parameters: { amount, token: token.symbol },
        missing_fields: [],
      };
    }
  }

  // ── Borrow ──
  const borrowMatch = text.match(
    /\b(?:tomar\s+emprestado|pedir\s+emprestado|pegar\s+emprestado|borrowing)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)\s+(\w+)(?:\s+(?:usando|com)\s+(\w+))?/i
  );
  if (borrowMatch) {
    const amount = parseFloat(borrowMatch[1].replace(",", "."));
    const tokenOut = resolveTokenFromText(borrowMatch[2]);
    const collateral = borrowMatch[3] ? resolveTokenFromText(borrowMatch[3]) : null;
    if (tokenOut.type === "exact" && amount > 0) {
      const missing: Array<"amount" | "token_out" | "collateral_token"> = [];
      if (!collateral || collateral.type !== "exact") missing.push("collateral_token");
      return {
        intent: "borrow",
        confidence: 0.85,
        parameters: {
          amount,
          token_out: tokenOut.symbol,
          collateral_token: collateral?.type === "exact" ? collateral.symbol : undefined,
        },
        missing_fields: missing,
      };
    }
  }

  // ── Questions / Explanations ──
  const questionPatterns = [
    "como funciona", "o que é", "o que significa", "explica", "explicar",
    "pode explicar", "me explica", "queria saber",
  ];
  const hasQuestion = questionPatterns.some(p => lower.includes(p)) || text.includes("?");
  if (hasQuestion) {
    return {
      intent: "explanation",
      confidence: 0.80,
      parameters: { topic: text },
      missing_fields: [],
      message: "", // Will be filled by LLM chat fallback
    };
  }

  return null;
}
