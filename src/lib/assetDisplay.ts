import { XSTOCKS } from "@/config/xstocks";

/** Prefer company / full token name; never show bare xStock mint symbols as the title. */
export function displayAssetName(symbol?: string | null, fallbackName?: string | null): string {
  const sym = (symbol || "").trim();
  if (!sym && fallbackName) return fallbackName;
  const upper = sym.toUpperCase();
  const x = XSTOCKS.find(
    (s) =>
      s.symbol.toUpperCase() === upper ||
      s.ticker.toUpperCase() === upper ||
      s.symbol.replace(/x$/i, "").toUpperCase() === upper,
  );
  if (x) {
    // Prefer full company name; if catalog only has ticker-like name, still prefer it over AMDx.
    return x.name || x.ticker;
  }
  if (fallbackName && fallbackName.trim() && fallbackName !== "Unknown Token") {
    return fallbackName.trim();
  }
  return sym || "—";
}

/** Equity ticker without the trailing x (AMD, not AMDx). Crypto keeps symbol. */
export function displayAssetTicker(symbol?: string | null): string {
  const sym = (symbol || "").trim();
  if (!sym) return "";
  const upper = sym.toUpperCase();
  const x = XSTOCKS.find(
    (s) =>
      s.symbol.toUpperCase() === upper ||
      s.ticker.toUpperCase() === upper ||
      s.symbol.replace(/x$/i, "").toUpperCase() === upper,
  );
  return x ? x.ticker : sym;
}

export function isXStockSymbol(symbol?: string | null): boolean {
  const sym = (symbol || "").trim().toUpperCase();
  if (!sym) return false;
  return XSTOCKS.some(
    (s) =>
      s.symbol.toUpperCase() === sym ||
      s.ticker.toUpperCase() === sym ||
      s.symbol.replace(/x$/i, "").toUpperCase() === sym,
  );
}
