import type { ExplainResult, HoldingImpactInput, NewsLang, RankedHeadline } from "./types.ts";

const HAIKU = "claude-haiku-5-5";

function moneyBrl(n: number): string {
  return `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function pct(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  const sign = n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

/** Deterministic template when LLM is off or fails — no pasted headline as "why". */
export function explainFallback(
  holding: HoldingImpactInput,
  headlines: RankedHeadline[],
  lang: NewsLang,
): ExplainResult {
  const primary = headlines[0];
  const change = pct(holding.change24hPct);
  const value = moneyBrl(holding.valueBrl);
  const weight =
    holding.weightPct != null && Number.isFinite(holding.weightPct)
      ? holding.weightPct.toFixed(0)
      : null;
  const sym = holding.symbol.toUpperCase();

  if (!primary) {
    const text =
      lang === "en"
        ? `No recent headline clearly about ${sym}. In your wallet: ${value}${weight ? ` (${weight}% of net worth)` : ""}; 24h: ${change}.`
        : `Não achamos uma manchete recente claramente sobre ${sym}. Na sua carteira: ${value}${weight ? ` (${weight}% do patrimônio)` : ""}; 24h: ${change}.`;
    return { text, explainsMove: "nao", primaryIndex: null, usedLlm: false };
  }

  const text =
    lang === "en"
      ? `The news mentions ${sym} directly; the price may react in the coming hours.`
      : `A notícia fala diretamente de ${sym}; o preço pode reagir nas próximas horas.`;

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

Audience: beginner and intermediate investors. Use plain, everyday language. Avoid jargon.

Rules:
- Never invent prices, %, or R$ amounts.
- Never recommend buy/sell/trade or say what the user "should" do.
- Never paste or quote the headline in English as the explanation — paraphrase the theme only from the given title/snippet.
- Max 2 short sentences: what the news is about + that the price may react. Do NOT include wallet value (the UI prints that once).
- No "buy", "sell", "invest", "allocate", "rebalance" language.

HOLDING symbol: ${holding.symbol}

HEADLINES (0-indexed; pick at most one as primary):
${lines.join("\n") || "(none)"}

Reply ONLY JSON:
{"text":"...","explains_move":"sim"|"parcial"|"nao","primary_index":number|null}

Language: ${localeHint}. Brand: whaile (lowercase).`;
}

function looksInventedNumbers(raw: string, filled: string, holding: HoldingImpactInput): boolean {
  const forbiddenAdvice = /\b(compre|venda|buy|sell|invista|invest|alavanq|leverage|garanto|guaranteed|rebalance|aloque)\b/i;
  if (forbiddenAdvice.test(raw) || forbiddenAdvice.test(filled)) return true;
  if (/R\$\s*[\d.,]+/.test(raw) && !raw.includes("{{VALUE_BRL}}")) return true;
  const pcts = raw.match(/[+-]?\d+[.,]?\d*\s*%/g) || [];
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
      "anthropic-version": "2026-10-21",
    };
    if (workspaceId) headers["anthropic-workspace-id"] = workspaceId;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: HAIKU,
        // Raciocínio conta no limite e o texto ocupa mais tokens no Haiku 5.5.
        max_tokens: 1200,
        output_config: { effort: "low" },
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

    // Reject if model just quoted the English headline.
    const primaryTitle = headlines[0]?.title || "";
    if (primaryTitle && draft.includes(primaryTitle.slice(0, Math.min(40, primaryTitle.length)))) {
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

    return { text: draft, explainsMove, primaryIndex, usedLlm: true };
  } catch (e) {
    console.warn("[news-explain] fail", e);
    return explainFallback(holding, headlines, lang);
  }
}
