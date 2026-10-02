/**
 * Fallback logos e cores de marca para tokens (cripto + ações tokenizadas).
 *
 * Usado por <CryptoLogo /> quando a API de preços (CoinGecko/Jupiter) não
 * retorna `image`, e pela distribuição de ativos para colorir cada fatia
 * com a cor da marca correspondente.
 *
 * Chaves são símbolos em UPPERCASE.
 */

// Logos oficiais em CDNs estáveis (CoinGecko para cripto, Parqet para ações).
export const SYMBOL_LOGOS: Record<string, string> = {
  // === Criptomoedas principais ===
  BTC: "https://assets.coingecko.com/coins/images/1/small/bitcoin.png",
  ETH: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
  SOL: "https://assets.coingecko.com/coins/images/4128/small/solana.png",
  USDC: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
  USDT: "https://assets.coingecko.com/coins/images/325/small/Tether.png",
  BNB: "https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png",
  XRP: "https://assets.coingecko.com/coins/images/44/small/xrp-symbol-white-128.png",
  ADA: "https://assets.coingecko.com/coins/images/975/small/cardano.png",
  DOGE: "https://assets.coingecko.com/coins/images/5/small/dogecoin.png",
  DOT: "https://assets.coingecko.com/coins/images/12171/small/polkadot.png",
  MATIC: "https://assets.coingecko.com/coins/images/4713/small/polygon.png",
  AVAX: "https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png",
  LINK: "https://assets.coingecko.com/coins/images/877/small/chainlink-new-logo.png",
  UNI: "https://assets.coingecko.com/coins/images/12504/small/uniswap-logo.png",
  LTC: "https://assets.coingecko.com/coins/images/2/small/litecoin.png",
  TRX: "https://assets.coingecko.com/coins/images/1094/small/tron-logo.png",
  ATOM: "https://assets.coingecko.com/coins/images/1481/small/cosmos_hub.png",
  AAVE: "https://assets.coingecko.com/coins/images/12645/small/AAVE.png",
  JUP: "https://assets.coingecko.com/coins/images/34188/small/jup.png",
  BONK: "https://assets.coingecko.com/coins/images/28600/small/bonk.jpg",
  JITOSOL: "https://assets.coingecko.com/coins/images/28046/small/JitoSOL-200.png",
  BSOL: "https://assets.coingecko.com/coins/images/26636/small/blazestake.png",
  MSOL: "https://assets.coingecko.com/coins/images/17752/small/mSOL.png",
  PAXG: "https://assets.coingecko.com/coins/images/9519/small/paxgold.png",
  USDY: "https://assets.coingecko.com/coins/images/32739/small/usdy.png",
  SYRUPUSDC: "https://assets.coingecko.com/coins/images/39325/small/syrup.png",

  // === Ações tokenizadas (xStocks) — Parqet ===
  AAPLX: "https://assets.parqet.com/logos/symbol/AAPL",
  TSLAX: "https://assets.parqet.com/logos/symbol/TSLA",
  NVDAX: "https://assets.parqet.com/logos/symbol/NVDA",
  MSFTX: "https://assets.parqet.com/logos/symbol/MSFT",
  GOOGLX: "https://assets.parqet.com/logos/symbol/GOOGL",
  METAX: "https://assets.parqet.com/logos/symbol/META",
  AMZNX: "https://assets.parqet.com/logos/symbol/AMZN",
  COINX: "https://assets.parqet.com/logos/symbol/COIN",
  MSTRX: "https://assets.parqet.com/logos/symbol/MSTR",
  SPYX: "https://assets.parqet.com/logos/symbol/SPY",
  MRVLX: "https://commons.wikimedia.org/wiki/Special:Redirect/file/Marvell%20Logo.svg",
  AVGOX: "https://assets.parqet.com/logos/symbol/AVGO",
  AMDX: "https://assets.parqet.com/logos/symbol/AMD",
  PLTRX: "https://assets.parqet.com/logos/symbol/PLTR",
  NFLXX: "https://assets.parqet.com/logos/symbol/NFLX",
  ADBEX: "https://assets.parqet.com/logos/symbol/ADBE",
  CRWDX: "https://assets.parqet.com/logos/symbol/CRWD",
  HOODX: "https://assets.parqet.com/logos/symbol/HOOD",
  RKLBX: "https://assets.parqet.com/logos/symbol/RKLB",
  SPCXX: "https://commons.wikimedia.org/wiki/Special:Redirect/file/SpaceX-Logo-Xonly.svg",
  XOMX: "https://assets.parqet.com/logos/symbol/XOM",
  CVXX: "https://assets.parqet.com/logos/symbol/CVX",
  NEEX: "https://assets.parqet.com/logos/symbol/NEE",
  AEPX: "https://assets.parqet.com/logos/symbol/AEP",
  XLEX: "https://xstocks-metadata.backed.fi/logos/tokens/XLEx.png",
  JPMX: "https://assets.parqet.com/logos/symbol/JPM",
  "BRK.BX": "https://assets.parqet.com/logos/symbol/BRK-B",
  VX: "https://assets.parqet.com/logos/symbol/V",
  MAX: "https://assets.parqet.com/logos/symbol/MA",
  QQQX: "https://assets.parqet.com/logos/symbol/QQQ",
};

// Cores de marca (fatias do gráfico de distribuição, badges, etc.).
export const BRAND_COLORS: Record<string, string> = {
  BTC: "#F7931A",
  ETH: "#627EEA",
  SOL: "#9945FF",
  USDC: "#2775CA",
  USDT: "#26A17B",
  BNB: "#F3BA2F",
  XRP: "#23292F",
  ADA: "#0033AD",
  DOGE: "#C2A633",
  DOT: "#E6007A",
  MATIC: "#8247E5",
  AVAX: "#E84142",
  LINK: "#2A5ADA",
  UNI: "#FF007A",
  ATOM: "#2E3148",
  AAVE: "#B6509E",
  JUP: "#FBA43A",
  BONK: "#FFBF00",
  PAXG: "#E5B04B",
  USDY: "#0EA5A4",
  SYRUPUSDC: "#8B5CF6",

  // xStocks — cores de marca
  AAPLX: "#A3AAAE",
  TSLAX: "#E31937",
  NVDAX: "#76B900",
  MSFTX: "#F25022",
  GOOGLX: "#4285F4",
  METAX: "#0668E1",
  AMZNX: "#FF9900",
  COINX: "#0052FF",
  MSTRX: "#F7931A",
  SPYX: "#1D4ED8",
};

export const getLogoForSymbol = (symbol?: string): string | undefined => {
  if (!symbol) return undefined;
  return SYMBOL_LOGOS[symbol.toUpperCase()];
};

export const getBrandColor = (symbol?: string): string | undefined => {
  if (!symbol) return undefined;
  return BRAND_COLORS[symbol.toUpperCase()];
};
