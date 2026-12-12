import type { ExplainResult, HoldingImpactInput, NewsLang, RankedHeadline } from "./types.ts";

const HAIKU = "claude-haiku-4-5-20251001";

function moneyBrl(n: number): string {
  return `R$ ${n.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}

function pct(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

/** Deterministic template when LLM is off or fails. */
export function explainFallback(
  holding: HoldingImpactInput,
  headlines: RankedHeadline[],
  lang: NewsLang,
): ExplainResult {
  const primary = headlines[0];
  const weight =
    holding.weightPct != null && Number.isFinite(holding.weightPct)
      ? holding.weightPct.toFixed(0)
      : null;
  const change = pct(holding.change24hPct);
  const value = moneyBrl(holding.valueBrl);

  if (!primary) {
    const text =
      lang === "en"
        ? `You hold about ${value} in ${holding.symbol}${weight ? ` (~${weight}% of your portfolio)` : ""}; in 24h it moved ${change}. We didn’t find a recent headline clearly about this asset.`
        : `Você tem cerca de ${value} em ${holding.symbol}${weight ? ` (~${weight}% da carteira)` : ""}; em 24h variou ${change}. Não achamos uma manchete recente claramente sobre esse ativo.`;
    return { text, explainsMove: "nao", primaryIndex: null, usedLlm: false };
  }

  const src = primary.source;
  const title = primary.title.slice(0, 120);
  const text =
    lang === "en"
      ? `${holding.symbol} (about ${value}${weight ? `, ${weight}% of your portfolio` : ""}) moved ${change} in 24h. A related headline: "${title}" (${src}). A news story can line up with a move without being the only cause — check before you decide anything.`
      : `${holding.symbol} (cerca de ${value}${weight ? `, ${weight}% da carteira` : ""}) variou ${change} em 24h. Manchete relacionada: "${title}" (${src}). Uma notícia pode coincidir com a variação sem ser a única causa — confira antes de decidir qualquer coisa.`;

  return {
    text,
    explainsMove: headlines.length ? "parcial" : "nao",
    primaryIndex: 0,
    usedLlm: false,
  };
}

function buildPrompt(holding: HoldingImpactInput, headlines: RankedHeadline[], lang: NewsLang): string {
  const lines = headlines.slice(0, 5).map((h, i) => {
    return `${i}. [${h.source}] ${h.title}${h.snippet ? ` — ${h.snippet.slice(0, 140)}` : ""}`;
  });
  const localeHint = lang === "en" ? "English" : "Portuguese (Brazil)";
  return `You explain how ONE news headline may relate to ONE crypto/RWA holding the user already owns.

Audience: beginner and intermediate investors. Use plain, everyday language. Avoid jargon (no "mark-to-market", "risk premium", "liquidity", "float", "microstructure", "venues", "narrative catalyst"). Prefer words like: price went up/down on the screen, fear, rules/government, more tokens for sale, partnership, uncertainty.

Rules:
- Never invent prices, %, or R$ amounts — only use the placeholders below.
- Never recommend buy/sell/trade or say what the user "should" do.
- Max 2 short sentences. Be concrete: what the news is about + how it can touch THIS holding size.
- Say clearly that the portfolio value on screen can change even if the user did nothing.

HOLDING:
- symbol: ${holding.symbol}
- VALUE_BRL_PLACEHOLDER (use exactly): {{VALUE_BRL}}
- CHANGE_24H_PLACEHOLDER (use exactly): {{CHANGE_24H}}
- WEIGHT_PLACEHOLDER (use exactly if weight known): {{WEIGHT_PCT}}
- risk notes: ${holding.riskNotes || "none"}
- parent: ${holding.parentSymbol || "n/a"}

HEADLINES (0-indexed; pick at most one as primary):
${lines.join("\n") || "(none)"}

Reply ONLY JSON:
{"text":"...use placeholders...","explains_move":"sim"|"parcial"|"nao","primary_index":number|null}

Language: ${localeHint}.`;
}

function fillPlaceholders(text: string, holding: HoldingImpactInput): string {
  const weight =
    holding.weightPct != null && Number.isFinite(holding.weightPct)
      ? `${holding.weightPct.toFixed(0)}%`
      : "—";
  return text
    .replaceAll("{{VALUE_BRL}}", moneyBrl(holding.valueBrl))
    .replaceAll("{{CHANGE_24H}}", pct(holding.change24hPct))
    .replaceAll("{{WEIGHT_PCT}}", weight);
}

function looksInventedNumbers(raw: string, filled: string, holding: HoldingImpactInput): boolean {
  // Reject if model left numbers that aren't our placeholders and aren't in headlines context loosely.
  const forbiddenAdvice = /\b(compre|venda|buy|sell|alavanq|leverage|garanto|guaranteed)\b/i;
  if (forbiddenAdvice.test(raw) || forbiddenAdvice.test(filled)) return true;

  // Invented R$ amounts: any R$ in raw before fill that isn't placeholder
  if (/R\$\s*[\d.,]+/.test(raw) && !raw.includes("{{VALUE_BRL}}")) return true;
  // Invented percent in raw that isn't placeholder
  const pcts = raw.match(/[+-]?\d+[.,]\d+\s*%/g) || [];
  for (const p of pcts) {
    if (!raw.includes("{{CHANGE_24H}}") && !raw.includes("{{WEIGHT_PCT}}")) {
      const n = Number(p.replace(",", ".").replace("%", "").trim());
      const known = holding.change24hPct;
      if (known == null || Math.abs(n - known) > 0.15) return true;
    }
  }
  return false;
}

export async function explainNewsImpact(opts: {
  holding: HoldingImpactInput;
  headlines: RankedHeadline[];
  lang: NewsLang;
  useLlm?: boolean;
}): Promise<ExplainResult> {
  const { holding, headlines, lang } = opts;
  const useLlm = opts.useLlm !== false;
  const apiKey = (Deno.env.get("ANTHROPIC_API_KEY") || "").trim();

  if (!useLlm || !apiKey || headlines.length === 0) {
    return explainFallback(holding, headlines, lang);
  }

  try {
    const workspaceId = Deno.env.get("ANTHROPIC_WORKSPACE_ID");
    const headers: Record<string, string> = {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    };
    if (workspaceId) headers["anthropic-workspace-id"] = workspaceId;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: HAIKU,
        max_tokens: 220,
        temperature: 0.2,
        messages: [{ role: "user", content: buildPrompt(holding, headlines, lang) }],
      }),
    });
    if (!res.ok) {
      console.warn("[news-explain] haiku", res.status);
      return explainFallback(holding, headlines, lang);
    }
    const json = await res.json();
    const block = Array.isArray(json?.content) ? json.content.find((c: { type?: string }) => c.type === "text") : null;
    const rawText = String(block?.text || "").trim();
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return explainFallback(holding, headlines, lang);
    const parsed = JSON.parse(jsonMatch[0]) as {
      text?: string;
      explains_move?: string;
      primary_index?: number | null;
    };
    const draft = String(parsed.text || "").trim();
    if (!draft) return explainFallback(holding, headlines, lang);

    if (looksInventedNumbers(draft, draft, holding)) {
      return explainFallback(holding, headlines, lang);
    }

    const filled = fillPlaceholders(draft, holding);
    if (looksInventedNumbers(draft, filled, holding)) {
      return explainFallback(holding, headlines, lang);
    }

    let primaryIndex =
      typeof parsed.primary_index === "number" && parsed.primary_index >= 0 && parsed.primary_index < headlines.length
        ? parsed.primary_index
        : headlines.length
          ? 0
          : null;
    const move = parsed.explains_move;
    const explainsMove: ExplainResult["explainsMove"] =
      move === "sim" || move === "parcial" || move === "nao" ? move : "parcial";

    return { text: filled, explainsMove, primaryIndex, usedLlm: true };
  } catch (e) {
    console.warn("[news-explain] fail", e);
    return explainFallback(holding, headlines, lang);
  }
}
