import ondoAsset from '@/assets/ondo-white.asset.json';
import uniAsset from '@/assets/uni-white.asset.json';
import moneroAsset from '@/assets/monero-official.png.asset.json';
import aaveAsset from '@/assets/aave-token-round.png.asset.json';
import nearAsset from '@/assets/near-official.asset.json';
import zcashAsset from '@/assets/zcash-official.asset.json';
import micronAsset from '@/assets/micron-xstock.png.asset.json';
import sandiskAsset from '@/assets/sandisk-xstock.png.asset.json';
import jitoAsset from '@/assets/jito-official.asset.json';
import jitosolAsset from '@/assets/jitosol-official.asset.json';
import jupiterAsset from '@/assets/jupiter-official.asset.json';
import jupiterLendAsset from '@/assets/jupiter-lend-official.asset.json';
import kaminoAsset from '@/assets/kamino-official.asset.json';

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
  WXRP: "https://assets.coingecko.com/coins/images/44/small/xrp-symbol-white-128.png",
  ONDO: ondoAsset.url,
  ADA: "https://assets.coingecko.com/coins/images/975/small/cardano.png",
  DOGE: "https://assets.coingecko.com/coins/images/5/small/dogecoin.png",
  DOT: "https://assets.coingecko.com/coins/images/12171/small/polkadot.png",
  MATIC: "https://assets.coingecko.com/coins/images/4713/small/polygon.png",
  AVAX: "https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png",
  LINK: "https://assets.coingecko.com/coins/images/877/small/chainlink-new-logo.png",
  UNI: uniAsset.url,
  LTC: "https://assets.coingecko.com/coins/images/2/small/litecoin.png",
  TRX: "https://assets.coingecko.com/coins/images/1094/small/tron-logo.png",
  ATOM: "https://assets.coingecko.com/coins/images/1481/small/cosmos_hub.png",
  AAVE: aaveAsset.url,
  XMR: moneroAsset.url,
  ZEC: zcashAsset.url,
  HYPE: "https://coin-images.coingecko.com/coins/images/50882/small/hyperliquid.jpg?1729431300",
  NEAR: nearAsset.url,
  WNEAR: nearAsset.url,
  JUP: jupiterAsset.url,
  JLUSDC: jupiterLendAsset.url,
  JUPSOL: jupiterAsset.url,
  JTO: jitoAsset.url,
  KMNO: kaminoAsset.url,
  KUSDC: kaminoAsset.url,
  KUSDT: kaminoAsset.url,
  KSOL: kaminoAsset.url,
  BONK: "https://assets.coingecko.com/coins/images/28600/small/bonk.jpg",
  JITOSOL: jitosolAsset.url,
  BSOL: "https://assets.coingecko.com/coins/images/26636/small/blazestake.png",
  MSOL: "https://assets.coingecko.com/coins/images/17752/small/mSOL.png",
  PAXG: "https://assets.coingecko.com/coins/images/9519/small/paxgold.png",
  USDY: "https://assets.coingecko.com/coins/images/32739/small/usdy.png",
  SYRUPUSDC: "https://assets.coingecko.com/coins/images/39325/small/syrup.png",

  // === Ações tokenizadas (xStocks) — imagens oficiais da Backed ===
  MUX: micronAsset.url,
  SNDKX: sandiskAsset.url,
  AAPLX: "https://xstocks-metadata.backed.fi/logos/tokens/AAPLx.png",
  TSLAX: "https://xstocks-metadata.backed.fi/logos/tokens/TSLAx.png",
  NVDAX: "https://xstocks-metadata.backed.fi/logos/tokens/NVDAx.png",
  MSFTX: "https://xstocks-metadata.backed.fi/logos/tokens/MSFTx.png",
  GOOGLX: "https://xstocks-metadata.backed.fi/logos/tokens/GOOGLx.png",
  METAX: "https://xstocks-metadata.backed.fi/logos/tokens/METAx.png",
  AMZNX: "https://xstocks-metadata.backed.fi/logos/tokens/AMZNx.png",
  COINX: "https://xstocks-metadata.backed.fi/logos/tokens/COINx.png",
  MSTRX: "https://xstocks-metadata.backed.fi/logos/tokens/MSTRx.png",
  SPYX: "https://xstocks-metadata.backed.fi/logos/tokens/SPYx.png",
  MRVLX: "https://xstocks-metadata.backed.fi/logos/tokens/MRVLx.png",
  AVGOX: "https://xstocks-metadata.backed.fi/logos/tokens/AVGOx.png",
  AMDX: "https://xstocks-metadata.backed.fi/logos/tokens/AMDx.png",
  PLTRX: "https://xstocks-metadata.backed.fi/logos/tokens/PLTRx.png",
  NFLXX: "https://xstocks-metadata.backed.fi/logos/tokens/NFLXx.png",
  ADBEX: "https://xstocks-metadata.backed.fi/logos/tokens/ADBEx.png",
  CRWDX: "https://xstocks-metadata.backed.fi/logos/tokens/CRWDx.png",
  HOODX: "https://xstocks-metadata.backed.fi/logos/tokens/HOODx.png",
  RKLBX: "https://xstocks-metadata.backed.fi/logos/tokens/RKLBx.png",
  SPACEX: "https://www.prestocks.com/logos/spacex.png",
  SPCXX: "https://xstocks-metadata.backed.fi/logos/tokens/SPCXx.png",
  XOMX: "https://xstocks-metadata.backed.fi/logos/tokens/XOMx.png",
  CVXX: "https://xstocks-metadata.backed.fi/logos/tokens/CVXx.png",
  NEEX: "https://xstocks-metadata.backed.fi/logos/tokens/NEEx.png",
  AEPX: "https://xstocks-metadata.backed.fi/logos/tokens/AEPx.png",
  XLEX: "https://xstocks-metadata.backed.fi/logos/tokens/XLEx.png",
  JPMX: "https://xstocks-metadata.backed.fi/logos/tokens/JPMx.png",
  "BRK.BX": "https://xstocks-metadata.backed.fi/logos/tokens/BRK.Bx.png",
  VX: "https://xstocks-metadata.backed.fi/logos/tokens/Vx.png",
  MAX: "https://xstocks-metadata.backed.fi/logos/tokens/MAx.png",
  QQQX: "https://xstocks-metadata.backed.fi/logos/tokens/QQQx.png",
  TTWOX: "https://xstocks-metadata.backed.fi/logos/tokens/TTWOx.png",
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
  AAVE: "#9896FF",
  HYPE: "#2CE8BD",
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
