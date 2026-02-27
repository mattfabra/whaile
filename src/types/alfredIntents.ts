import { z } from "zod";

// ── Base Intent Fields ──
const BaseIntentSchema = z.object({
  confidence: z.number().min(0).max(1),
  message: z.string().optional(),
});

// ── Swap ──
export const SwapIntentSchema = BaseIntentSchema.extend({
  intent: z.literal("swap"),
  parameters: z.object({
    amount: z.number().positive().optional(),
    token_in: z.string().optional(),
    token_out: z.string().optional(),
  }),
  missing_fields: z.array(z.enum(["amount", "token_in", "token_out"])),
});

// ── Staking ──
export const StakingIntentSchema = BaseIntentSchema.extend({
  intent: z.literal("staking"),
  parameters: z.object({
    amount: z.number().positive().optional(),
    token: z.string().optional(),
    lock_days: z.number().int().positive().optional(),
  }),
  missing_fields: z.array(z.enum(["amount", "token", "lock_days"])),
});

// ── Lending ──
export const LendingIntentSchema = BaseIntentSchema.extend({
  intent: z.literal("lending"),
  parameters: z.object({
    amount: z.number().positive().optional(),
    token: z.string().optional(),
  }),
  missing_fields: z.array(z.enum(["amount", "token"])),
});

// ── Borrow ──
export const BorrowIntentSchema = BaseIntentSchema.extend({
  intent: z.literal("borrow"),
  parameters: z.object({
    amount: z.number().positive().optional(),
    token_out: z.string().optional(),
    collateral_token: z.string().optional(),
  }),
  missing_fields: z.array(z.enum(["amount", "token_out", "collateral_token"])),
});

// ── Insurance ──
export const InsuranceIntentSchema = BaseIntentSchema.extend({
  intent: z.literal("insurance"),
  parameters: z.object({
    coverage_amount_usd: z.number().positive().optional(),
    risk_type: z.string().optional(),
    duration_days: z.number().int().positive().optional(),
    payment_token: z.string().optional(),
    insurance_type: z.enum(["p2p", "blockchain"]).optional(),
  }),
  missing_fields: z.array(z.string()),
});

// ── Portfolio / Explanation / Unknown ──
export const PortfolioIntentSchema = BaseIntentSchema.extend({
  intent: z.literal("portfolio"),
  parameters: z.object({
    query_type: z.string().optional(),
    time_filter: z.string().optional(),
  }),
  missing_fields: z.array(z.string()),
});

export const ExplanationIntentSchema = BaseIntentSchema.extend({
  intent: z.literal("explanation"),
  parameters: z.object({
    topic: z.string(),
  }),
  missing_fields: z.array(z.never()).default([]),
  message: z.string(), // required for explanation
});

export const UnknownIntentSchema = BaseIntentSchema.extend({
  intent: z.literal("unknown"),
  parameters: z.object({}).passthrough(),
  missing_fields: z.array(z.never()).default([]),
  message: z.string(),
});

// ── Union ──
export const AlfredIntentSchema = z.discriminatedUnion("intent", [
  SwapIntentSchema,
  StakingIntentSchema,
  LendingIntentSchema,
  BorrowIntentSchema,
  InsuranceIntentSchema,
  PortfolioIntentSchema,
  ExplanationIntentSchema,
  UnknownIntentSchema,
]);

export type SwapIntent = z.infer<typeof SwapIntentSchema>;
export type StakingIntent = z.infer<typeof StakingIntentSchema>;
export type LendingIntent = z.infer<typeof LendingIntentSchema>;
export type BorrowIntent = z.infer<typeof BorrowIntentSchema>;
export type InsuranceIntent = z.infer<typeof InsuranceIntentSchema>;
export type PortfolioIntent = z.infer<typeof PortfolioIntentSchema>;
export type ExplanationIntent = z.infer<typeof ExplanationIntentSchema>;
export type UnknownIntent = z.infer<typeof UnknownIntentSchema>;
export type AlfredIntent = z.infer<typeof AlfredIntentSchema>;

// ── Constants ──
export const CONFIDENCE_THRESHOLD = 0.75;

// ── Helpers ──
export function isOperationIntent(intent: AlfredIntent): intent is SwapIntent | StakingIntent | LendingIntent | BorrowIntent | InsuranceIntent {
  return ["swap", "staking", "lending", "borrow", "insurance"].includes(intent.intent);
}

export function isComplete(intent: AlfredIntent): boolean {
  return intent.missing_fields.length === 0;
}

// Map missing field names to user-friendly Portuguese questions
const fieldQuestions: Record<string, string> = {
  amount: "Qual valor deseja usar?",
  token_in: "De qual moeda deseja converter?",
  token_out: "Para qual moeda deseja converter?",
  token: "Qual token deseja usar?",
  lock_days: "Por quantos dias deseja manter?",
  collateral_token: "Qual token deseja usar como colateral?",
  coverage_amount_usd: "Qual valor de cobertura em USD?",
  risk_type: "Qual tipo de risco deseja cobrir?",
  duration_days: "Qual a duração da cobertura em dias?",
  payment_token: "Em qual token deseja pagar?",
  insurance_type: "Qual tipo de seguro: P2P ou Blockchain?",
};

export function getNextQuestion(intent: AlfredIntent): string {
  if (intent.missing_fields.length === 0) return "";
  const field = intent.missing_fields[0] as string;
  return fieldQuestions[field] || `Por favor, informe: ${field}`;
}
