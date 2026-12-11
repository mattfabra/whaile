/**
 * Cores de marca para a barra da cesta temática (hex fixos, não tokens de tema).
 * Chave = símbolo do catálogo (xStock ou cripto).
 */
const BRAND: Record<string, string> = {
  NVDAx: "#76B900",
  TSLAx: "#E31937",
  AVGOx: "#CC0000",
  AMDx: "#1A1A1A",
  PLTRx: "#8B919A",
  GOOGLx: "#4285F4",
  MSFTx: "#00A4EF",
  AAPLx: "#A2AAAD",
  NFLXx: "#E50914",
  SPYx: "#0033A0",
  MUx: "#0D2240",
  SNDKx: "#ED1C24",
  SOL: "#9945FF",
  JUP: "#C7F284",
  RAY: "#4B5CFF",
  PYTH: "#E6DAFE",
  BTC: "#F7931A",
  ETH: "#627EEA",
  USDC: "#2775CA",
  USDT: "#26A17B",
};

const FALLBACK = [
  "#0EA5E9",
  "#22C55E",
  "#F59E0B",
  "#A855F7",
  "#EF4444",
  "#14B8A6",
];

export function themeBasketBrandColor(symbol: string, fallbackIndex = 0): string {
  const key = String(symbol || "").trim();
  if (BRAND[key]) return BRAND[key];
  const upper = key.toUpperCase();
  const hit = Object.entries(BRAND).find(([s]) => s.toUpperCase() === upper);
  if (hit) return hit[1];
  return FALLBACK[Math.abs(fallbackIndex) % FALLBACK.length];
}
