import { SWAP_TOKEN_CATALOG } from "./swapTokenCatalog";
import { XSTOCKS } from "./xstocks";

/**
 * Assets a user can actually buy in whaile (read-only list for search and research UI).
 * Market symbol -> symbol the Swap already understands.
 */
const MARKET_TO_SWAP: Record<string, string> = {
  SOL: "SOL", USDC: "USDC", USDT: "USDT", BTC: "BTC", WBTC: "BTC", ETH: "ETH", WETH: "ETH",
  JUP: "JUP", BONK: "BONK", RAY: "RAY", PYTH: "PYTH", RNDR: "RNDR", RENDER: "RNDR",
  PAXG: "PAXG", USDY: "USDY", NEAR: "wNEAR", WXRP: "XRP",
};
for (const token of SWAP_TOKEN_CATALOG) MARKET_TO_SWAP[token.symbol.toUpperCase()] = token.symbol;
for (const stock of XSTOCKS) MARKET_TO_SWAP[stock.symbol.toUpperCase()] = stock.symbol;

/** Swap symbol for a market symbol, or null when whaile does not offer the asset. */
export const whaileSwapSymbol = (symbol?: string | null): string | null =>
  MARKET_TO_SWAP[(symbol || "").trim().toUpperCase()] ?? null;

export const isWhaileAsset = (symbol?: string | null): boolean => whaileSwapSymbol(symbol) !== null;
