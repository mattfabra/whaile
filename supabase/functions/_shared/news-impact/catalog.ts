/** Symbol → CoinGecko id + search aliases for news ranking. */

export type NewsCatalogEntry = {
  symbol: string;
  coingeckoId: string;
  aliases: string[];
};

const ENTRIES: NewsCatalogEntry[] = [
  { symbol: "BTC", coingeckoId: "bitcoin", aliases: ["bitcoin", "btc", "btc-usd"] },
  { symbol: "WBTC", coingeckoId: "wrapped-bitcoin", aliases: ["wrapped bitcoin", "wbtc", "bitcoin"] },
  { symbol: "CBBTC", coingeckoId: "coinbase-wrapped-btc", aliases: ["coinbase wrapped btc", "cbbtc", "bitcoin"] },
  { symbol: "ETH", coingeckoId: "ethereum", aliases: ["ethereum", "eth", "ether"] },
  { symbol: "SOL", coingeckoId: "solana", aliases: ["solana", "sol"] },
  { symbol: "HYPE", coingeckoId: "hyperliquid", aliases: ["hyperliquid", "hype"] },
  { symbol: "JTO", coingeckoId: "jito-governance-token", aliases: ["jito", "jto"] },
  { symbol: "JUP", coingeckoId: "jupiter-exchange-solana", aliases: ["jupiter", "jup"] },
  { symbol: "RAY", coingeckoId: "raydium", aliases: ["raydium", "ray"] },
  { symbol: "ORCA", coingeckoId: "orca", aliases: ["orca"] },
  { symbol: "PYTH", coingeckoId: "pyth-network", aliases: ["pyth"] },
  { symbol: "WIF", coingeckoId: "dogwifcoin", aliases: ["dogwifhat", "wif", "dogwif"] },
  { symbol: "BONK", coingeckoId: "bonk", aliases: ["bonk"] },
  { symbol: "ZEC", coingeckoId: "zcash", aliases: ["zcash", "zec"] },
  { symbol: "RENDER", coingeckoId: "render-token", aliases: ["render", "rndr"] },
  { symbol: "RNDR", coingeckoId: "render-token", aliases: ["render", "rndr"] },
  { symbol: "ONDO", coingeckoId: "ondo-finance", aliases: ["ondo"] },
  { symbol: "USDY", coingeckoId: "ondo-us-dollar-yield", aliases: ["usdy", "ondo"] },
  { symbol: "JLP", coingeckoId: "jupiter-perpetuals-liquidity-provider-token", aliases: ["jlp", "jupiter lp", "jupiter perpetuals"] },
  { symbol: "USDT", coingeckoId: "tether", aliases: ["tether", "usdt"] },
  { symbol: "USDC", coingeckoId: "usd-coin", aliases: ["usd coin", "usdc", "circle"] },
  // xStocks / equity wrappers (Backed / similar)
  { symbol: "AAPL", coingeckoId: "apple", aliases: ["apple", "aapl", "aapl.x", "aaplx"] },
  { symbol: "AAPLX", coingeckoId: "apple", aliases: ["apple", "aapl", "aapl.x", "aaplx"] },
  { symbol: "TSLA", coingeckoId: "tesla", aliases: ["tesla", "tsla", "tsla.x", "tslax", "elon musk"] },
  { symbol: "TSLAX", coingeckoId: "tesla", aliases: ["tesla", "tsla", "tsla.x", "tslax", "elon musk"] },
  { symbol: "NVDA", coingeckoId: "nvidia", aliases: ["nvidia", "nvda", "nvda.x", "nvdax", "jensen huang"] },
  { symbol: "NVDAX", coingeckoId: "nvidia", aliases: ["nvidia", "nvda", "nvda.x", "nvdax", "jensen huang"] },
  { symbol: "MSFT", coingeckoId: "microsoft", aliases: ["microsoft", "msft", "msft.x", "msftx"] },
  { symbol: "MSFTX", coingeckoId: "microsoft", aliases: ["microsoft", "msft", "msft.x", "msftx"] },
  { symbol: "AMZN", coingeckoId: "amazon", aliases: ["amazon", "amzn", "amzn.x", "amznx"] },
  { symbol: "AMZNX", coingeckoId: "amazon", aliases: ["amazon", "amzn", "amzn.x", "amznx"] },
  { symbol: "GOOGL", coingeckoId: "alphabet", aliases: ["alphabet", "google", "googl", "googlx"] },
  { symbol: "GOOGLX", coingeckoId: "alphabet", aliases: ["alphabet", "google", "googl", "googlx"] },
  { symbol: "META", coingeckoId: "meta", aliases: ["meta", "facebook", "metax", "zuckerberg"] },
  { symbol: "METAX", coingeckoId: "meta", aliases: ["meta", "facebook", "metax", "zuckerberg"] },
  { symbol: "COIN", coingeckoId: "coinbase", aliases: ["coinbase", "coin", "coinx"] },
  { symbol: "COINX", coingeckoId: "coinbase", aliases: ["coinbase", "coin", "coinx"] },
  { symbol: "MSTR", coingeckoId: "microstrategy", aliases: ["microstrategy", "mstr", "mstrx", "michael saylor"] },
  { symbol: "MSTRX", coingeckoId: "microstrategy", aliases: ["microstrategy", "mstr", "mstrx", "michael saylor"] },
  { symbol: "SPYX", coingeckoId: "spdr-s-p-500-etf-trust", aliases: ["s&p 500", "sp500", "spy", "spyx"] },
  { symbol: "NFLXX", coingeckoId: "netflix", aliases: ["netflix", "nflx", "nflxx"] },
  { symbol: "AVGOX", coingeckoId: "broadcom", aliases: ["broadcom", "avgo", "avgox"] },
  { symbol: "AMDX", coingeckoId: "amd", aliases: ["amd", "amdx", "advanced micro devices"] },
  { symbol: "PLTRX", coingeckoId: "palantir", aliases: ["palantir", "pltr", "pltrx"] },
  { symbol: "MUX", coingeckoId: "micron-technology", aliases: ["micron", "mu", "mux"] },
];

const BY_SYMBOL = new Map(ENTRIES.map((e) => [e.symbol.toUpperCase(), e]));

export function getNewsCatalogEntry(symbol: string): NewsCatalogEntry | null {
  const raw = symbol.trim().toUpperCase();
  const s = raw.replace(/\.X$/i, "");
  return BY_SYMBOL.get(raw) || BY_SYMBOL.get(s) || null;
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
