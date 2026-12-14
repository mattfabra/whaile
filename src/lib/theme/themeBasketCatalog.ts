/**
 * Temas → ativos negociáveis na Whaile (só catálogo local).
 * Pesos padrão somam 100; o card redistribui ao desmarcar.
 */
import { XSTOCKS } from "@/config/xstocks";
import { SWAP_TOKEN_CATALOG } from "@/config/swapTokenCatalog";

export interface ThemeBasketAsset {
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
  logoURI?: string;
  /** Peso padrão 0–100. */
  defaultWeight: number;
}

export interface ThemeBasketDefinition {
  id: string;
  label: string;
  /** Palavras/frases que disparam o card (PT/EN). */
  keywords: RegExp;
  assets: ThemeBasketAsset[];
}

/** xStocks com liquidez fraca / impacto alto — fora do basket MVP. */
export const BASKET_BLOCKED_SYMBOLS = new Set(["CRWDx", "NEEx"]);

/**
 * Hard cap for atomic baskets: Jito bundles ≤5 txs, 1 tip + N swaps → max 4 legs.
 * Also used as the default-selection soft cap.
 */
export const THEME_BASKET_MAX_LEGS = 4;

function xstock(symbol: string, weight: number): ThemeBasketAsset | null {
  if (BASKET_BLOCKED_SYMBOLS.has(symbol)) return null;
  const row = XSTOCKS.find((x) => x.symbol === symbol);
  if (!row) return null;
  return {
    symbol: row.symbol,
    name: row.name,
    mint: row.mint,
    decimals: row.decimals,
    logoURI: row.logoURI,
    defaultWeight: weight,
  };
}

const CRYPTO_KNOWN: Record<string, Omit<ThemeBasketAsset, "defaultWeight">> = {
  SOL: {
    symbol: "SOL",
    name: "Solana",
    mint: "So11111111111111111111111111111111111111112",
    decimals: 9,
  },
  JUP: {
    symbol: "JUP",
    name: "Jupiter",
    mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    decimals: 6,
  },
  RAY: {
    symbol: "RAY",
    name: "Raydium",
    mint: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
    decimals: 6,
  },
  PYTH: {
    symbol: "PYTH",
    name: "Pyth Network",
    mint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
    decimals: 6,
  },
};

function crypto(symbol: string, weight: number): ThemeBasketAsset | null {
  const upper = symbol.toUpperCase();
  const known = CRYPTO_KNOWN[upper];
  if (known) return { ...known, defaultWeight: weight };
  const row = SWAP_TOKEN_CATALOG.find((t) => t.symbol.toUpperCase() === upper);
  if (!row) return null;
  return {
    symbol: row.symbol,
    name: row.name,
    mint: row.address,
    decimals: row.decimals,
    logoURI: row.logoURI,
    defaultWeight: weight,
  };
}

function pack(assets: Array<ThemeBasketAsset | null>): ThemeBasketAsset[] {
  return assets.filter((a): a is ThemeBasketAsset => !!a);
}

export const THEME_BASKETS: ThemeBasketDefinition[] = [
  {
    id: "ai-chips-tesla",
    label: "IA, chips e Tesla",
    keywords:
      /\b(?:bullish\s+em\s+)?(?:ia|ai|intelig[eê]ncia\s+artificial|chips?|semicondut|nvidia|tesla|broadcom|avgox?)\b/i,
    assets: pack([
      xstock("NVDAx", 40),
      xstock("TSLAx", 30),
      xstock("AVGOx", 30),
      xstock("AMDx", 0),
      xstock("PLTRx", 0),
      xstock("GOOGLx", 0),
      xstock("MSFTx", 0),
    ]),
  },
  {
    id: "solana-defi",
    label: "Solana DeFi",
    keywords: /\b(?:solana\s+)?defi\b|\bjupiter\b|\bjup\b|\braydium\b|\bpyth\b/i,
    assets: pack([
      crypto("SOL", 40),
      crypto("JUP", 35),
      crypto("RAY", 0),
      crypto("PYTH", 0),
    ]),
  },
  {
    id: "mega-tech",
    label: "Big Tech",
    keywords: /\b(?:big\s*tech|mega\s*cap|apple|microsoft|google|meta|nasdaq)\b/i,
    assets: pack([
      xstock("AAPLx", 25),
      xstock("MSFTx", 25),
      xstock("GOOGLx", 25),
      xstock("SPYx", 25),
      xstock("NFLXx", 0),
    ]),
  },
];

/** Peso 0 = disponível no tema mas desligado por padrão. */
export function defaultSelected(assets: ThemeBasketAsset[]): ThemeBasketAsset[] {
  const on = assets.filter((a) => a.defaultWeight > 0);
  return on.length
    ? on.slice(0, THEME_BASKET_MAX_LEGS)
    : assets.slice(0, Math.min(3, THEME_BASKET_MAX_LEGS));
}

export function equalWeights(symbols: string[]): Record<string, number> {
  const n = symbols.length;
  if (n <= 0) return {};
  const base = Math.floor(100 / n);
  const rem = 100 - base * n;
  const out: Record<string, number> = {};
  symbols.forEach((s, i) => {
    out[s] = base + (i < rem ? 1 : 0);
  });
  return out;
}

export function catalogWeights(assets: ThemeBasketAsset[]): Record<string, number> {
  const selected = defaultSelected(assets);
  const sum = selected.reduce((a, b) => a + b.defaultWeight, 0);
  if (!(sum > 0)) return equalWeights(selected.map((a) => a.symbol));
  const out: Record<string, number> = {};
  let allocated = 0;
  selected.forEach((a, i) => {
    if (i === selected.length - 1) out[a.symbol] = Math.max(0, 100 - allocated);
    else {
      const w = Math.round((a.defaultWeight / sum) * 100);
      out[a.symbol] = w;
      allocated += w;
    }
  });
  return out;
}

export function resolveThemeBasket(userText: string, assistantText = ""): ThemeBasketDefinition | null {
  const hay = `${userText}\n${assistantText}`;
  for (const theme of THEME_BASKETS) {
    if (theme.keywords.test(hay) && theme.assets.length >= 2) return theme;
  }
  return null;
}

export function redistributeWeights(
  current: Record<string, number>,
  enabled: string[],
  mode: "equal" | "custom",
): Record<string, number> {
  if (!enabled.length) return {};
  if (mode === "equal") return equalWeights(enabled);
  const subset = enabled.map((s) => ({ s, w: Math.max(0, Number(current[s]) || 0) }));
  const sum = subset.reduce((a, b) => a + b.w, 0);
  if (!(sum > 0)) return equalWeights(enabled);
  const out: Record<string, number> = {};
  let allocated = 0;
  subset.forEach((row, i) => {
    if (i === subset.length - 1) out[row.s] = Math.max(0, 100 - allocated);
    else {
      const w = Math.round((row.w / sum) * 100);
      out[row.s] = w;
      allocated += w;
    }
  });
  return out;
}
