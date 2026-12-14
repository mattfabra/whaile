/**
 * Presentation helpers for Alfred confirmation drawer.
 * Never mutates ConfirmationData — execution still reads the full payload.
 */

/** Always omitted from the generic key/value list (fee UI removed while rate is 0). */
export const CONFIRM_HIDDEN_DETAIL_KEYS = new Set([
  "whaileFee",
  "whaileFeeBRL",
  "totalBRL",
  "legsJson",
  "fromMint",
]);

/** theme_basket renders these in dedicated sections — skip in the generic list. */
const THEME_BASKET_SECTION_KEYS = new Set([
  "tema",
  "pagarCom",
  "total",
  "pernas",
  "assinatura",
  "aviso",
]);

const DETAIL_LABELS: Record<string, string> = {
  de: "De",
  para: "Para",
  origem: "Origem",
  destino: "Destino",
  amount: "Valor",
  valor: "Valor",
  token: "Token",
  product: "Produto",
  productKey: "Produto",
  impacto: "Impacto",
  slippage: "Slippage",
  route: "Rota",
  pool: "Pool",
  type: "Tipo",
  stakingType: "Tipo",
  basketLeg: "Perna",
};

export function confirmDetailLabel(key: string): string {
  if (DETAIL_LABELS[key]) return DETAIL_LABELS[key];
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function isLongConfirmValue(value: unknown): boolean {
  const text = String(value ?? "");
  return text.length > 28 || /[;{[]/.test(text) || text.includes(" → ");
}

export interface ThemeBasketLegView {
  symbol: string;
  weightPct: number | null;
  fromAmount: number | null;
}

export function parseThemeBasketLegs(details: Record<string, unknown>): ThemeBasketLegView[] {
  const raw = details.legsJson;
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((leg: any) => {
        const symbol = String(leg?.symbol || "").trim();
        if (!symbol) return null;
        const weightPct = Number(leg?.weightPct);
        const fromAmount = Number(leg?.fromAmount ?? leg?.usdcAmount);
        return {
          symbol,
          weightPct: Number.isFinite(weightPct) ? weightPct : null,
          fromAmount: Number.isFinite(fromAmount) && fromAmount > 0 ? fromAmount : null,
        } satisfies ThemeBasketLegView;
      })
      .filter(Boolean) as ThemeBasketLegView[];
  } catch {
    return [];
  }
}

export function visibleConfirmDetails(
  details: Record<string, unknown>,
  operation: string,
): Array<[string, unknown]> {
  return Object.entries(details).filter(([key]) => {
    if (CONFIRM_HIDDEN_DETAIL_KEYS.has(key)) return false;
    if (operation === "theme_basket") return false; // fully custom layout
    if (THEME_BASKET_SECTION_KEYS.has(key)) return false;
    if (operation === "transfer" && (key === "toAddress" || key === "warning")) return false;
    return true;
  });
}
