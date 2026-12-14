export type NewsLang = "pt" | "en";

export type RankedHeadline = {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string;
  snippet?: string;
  score: number;
  matchKind?: string;
  /** Holding symbol that cited in title/snippet — required for alerts. */
  matchedSymbol?: string;
  provider?: string;
};

export type HoldingImpactInput = {
  symbol: string;
  valueBrl: number;
  change24hPct?: number | null;
  weightPct?: number | null;
  riskNotes?: string;
  parentSymbol?: string;
};

export type ExplainResult = {
  text: string;
  explainsMove: "sim" | "parcial" | "nao";
  primaryIndex: number | null;
  usedLlm: boolean;
};
