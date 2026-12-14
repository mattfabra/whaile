/** Symbol → CoinGecko id + search aliases for news ranking. */

export type NewsCatalogEntry = {
  symbol: string;
  coingeckoId: string;
  aliases: string[];
};

const ENTRIES: NewsCatalogEntry[] = [
  { symbol: "BTC", coingeckoId: "bitcoin", aliases: ["bitcoin", "btc", "btc-usd"] },
  { symbol: "ETH", coingeckoId: "ethereum", aliases: ["ethereum", "eth", "ether"] },
  { symbol: "SOL", coingeckoId: "solana", aliases: ["solana", "sol"] },
  { symbol: "JTO", coingeckoId: "jito-governance-token", aliases: ["jito", "jto"] },
  { symbol: "JUP", coingeckoId: "jupiter-exchange-solana", aliases: ["jupiter", "jup"] },
  { symbol: "RAY", coingeckoId: "raydium", aliases: ["raydium", "ray"] },
  { symbol: "ORCA", coingeckoId: "orca", aliases: ["orca"] },
  { symbol: "PYTH", coingeckoId: "pyth-network", aliases: ["pyth"] },
  { symbol: "WIF", coingeckoId: "dogwifcoin", aliases: ["dogwifhat", "wif", "dogwif"] },
  { symbol: "BONK", coingeckoId: "bonk", aliases: ["bonk"] },
  { symbol: "RENDER", coingeckoId: "render-token", aliases: ["render", "rndr"] },
  { symbol: "RNDR", coingeckoId: "render-token", aliases: ["render", "rndr"] },
  { symbol: "ONDO", coingeckoId: "ondo-finance", aliases: ["ondo"] },
  { symbol: "USDY", coingeckoId: "ondo-us-dollar-yield", aliases: ["usdy", "ondo"] },
  { symbol: "JLP", coingeckoId: "jupiter-perpetuals-liquidity-provider-token", aliases: ["jlp", "jupiter lp", "jupiter perpetuals"] },
  { symbol: "USDT", coingeckoId: "tether", aliases: ["tether", "usdt"] },
  { symbol: "USDC", coingeckoId: "usd-coin", aliases: ["usd coin", "usdc", "circle"] },
  { symbol: "AAPL", coingeckoId: "apple", aliases: ["apple", "aapl", "aapl.x"] },
  { symbol: "TSLA", coingeckoId: "tesla", aliases: ["tesla", "tsla", "tsla.x"] },
  { symbol: "NVDA", coingeckoId: "nvidia", aliases: ["nvidia", "nvda", "nvda.x"] },
  { symbol: "MSFT", coingeckoId: "microsoft", aliases: ["microsoft", "msft"] },
  { symbol: "AMZN", coingeckoId: "amazon", aliases: ["amazon", "amzn"] },
  { symbol: "GOOGL", coingeckoId: "alphabet", aliases: ["alphabet", "google", "googl"] },
  { symbol: "META", coingeckoId: "meta", aliases: ["meta", "facebook"] },
  { symbol: "COIN", coingeckoId: "coinbase", aliases: ["coinbase", "coin"] },
  { symbol: "MSTR", coingeckoId: "microstrategy", aliases: ["microstrategy", "strategy", "mstr"] },
];

const BY_SYMBOL = new Map(ENTRIES.map((e) => [e.symbol.toUpperCase(), e]));

export function getNewsCatalogEntry(symbol: string): NewsCatalogEntry | null {
  const s = symbol.trim().toUpperCase().replace(/\.X$/i, "");
  return BY_SYMBOL.get(s) || null;
}

export function newsSearchTerms(symbol: string): string[] {
  const entry = getNewsCatalogEntry(symbol);
  const base = symbol.trim().toUpperCase().replace(/\.X$/i, "");
  if (!entry) return [base.toLowerCase(), base];
  return [...new Set([entry.symbol.toLowerCase(), ...entry.aliases.map((a) => a.toLowerCase())])];
}

export function coingeckoIdForSymbol(symbol: string): string | null {
  return getNewsCatalogEntry(symbol)?.coingeckoId ?? null;
}
