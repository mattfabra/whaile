import ondoAsset from '@/assets/ondo-white.asset.json';
import uniAsset from '@/assets/uni-white.asset.json';
import moneroAsset from '@/assets/monero-official.png.asset.json';
import aaveAsset from '@/assets/aave-token-round.png.asset.json';
import nearAsset from '@/assets/near-official.asset.json';
import zcashAsset from '@/assets/zcash-official.asset.json';
import { STOCK_LOGOS } from './stockLogos';
import trxAsset from '@/assets/crypto/trx-hd.png.asset.json';
import suiAsset from '@/assets/crypto/sui-hd.png.asset.json';
import enaAsset from '@/assets/crypto/ena-hd.png.asset.json';
import renderAsset from '@/assets/crypto/render-hd.png.asset.json';
import bsolAsset from '@/assets/crypto/bsol-hd.png.asset.json';
import usdyAsset from '@/assets/crypto/usdy-hd.png.asset.json';
import syrupUsdcAsset from '@/assets/crypto/syrupusdc-hd.png.asset.json';
import rayAsset from '@/assets/crypto/ray-hd.jpg.asset.json';
import pythAsset from '@/assets/crypto/pyth-hd.png.asset.json';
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
  BTC: "https://assets.coingecko.com/coins/images/1/large/bitcoin.png",
  ETH: "https://assets.coingecko.com/coins/images/279/large/ethereum.png",
  SOL: "https://assets.coingecko.com/coins/images/4128/large/solana.png",
  USDC: "https://assets.coingecko.com/coins/images/6319/large/usdc.png",
  USDT: "https://assets.coingecko.com/coins/images/325/large/Tether.png",
  BNB: "https://assets.coingecko.com/coins/images/825/large/bnb-icon2_2x.png",
  XRP: "https://assets.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png",
  WXRP: "https://assets.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png",
  ONDO: ondoAsset.url,
  ADA: "https://assets.coingecko.com/coins/images/975/large/cardano.png",
  DOGE: "https://assets.coingecko.com/coins/images/5/large/dogecoin.png",
  DOT: "https://assets.coingecko.com/coins/images/12171/large/polkadot.png",
  MATIC: "https://assets.coingecko.com/coins/images/4713/large/polygon.png",
  AVAX: "https://assets.coingecko.com/coins/images/12559/large/Avalanche_Circle_RedWhite_Trans.png",
  LINK: "https://assets.coingecko.com/coins/images/877/large/chainlink-new-logo.png",
  UNI: uniAsset.url,
  LTC: "https://assets.coingecko.com/coins/images/2/large/litecoin.png",
  TRX: trxAsset.url,
  SUI: suiAsset.url,
  ENA: enaAsset.url,
  RENDER: renderAsset.url,
  RNDR: renderAsset.url,
  RAY: rayAsset.url,
  PYTH: pythAsset.url,
  WUNI: uniAsset.url,
  ATOM: "https://assets.coingecko.com/coins/images/1481/large/cosmos_hub.png",
  AAVE: aaveAsset.url,
  XMR: moneroAsset.url,
  ZEC: zcashAsset.url,
  HYPE: "https://coin-images.coingecko.com/coins/images/50882/large/hyperliquid.jpg?1729431300",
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
  BONK: "https://assets.coingecko.com/coins/images/28600/large/bonk.jpg",
  JITOSOL: jitosolAsset.url,
  BSOL: bsolAsset.url,
  MSOL: "https://assets.coingecko.com/coins/images/17752/large/mSOL.png",
  PAXG: "https://assets.coingecko.com/coins/images/9519/large/paxgold.png",
  USDY: usdyAsset.url,
  SYRUPUSDC: syrupUsdcAsset.url,

  // === Ações: logos oficiais das empresas (ver stockLogos) ===
  SPACEX: "https://www.prestocks.com/logos/spacex.png",
};

for (const [ticker, url] of Object.entries(STOCK_LOGOS)) {
  SYMBOL_LOGOS[`${ticker}X`] = url;
}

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
  WUNI: "#FF007A",
  TRX: "#EB0029",
  SUI: "#4DA2FF",
  ENA: "#7A7A7A",
  RENDER: "#CF1011",
  ATOM: "#2E3148",
  AAVE: "#9896FF",
  HYPE: "#2CE8BD",
  JUP: "#FBA43A",
  BONK: "#FFBF00",
  PAXG: "#E5B04B",
  USDY: usdyAsset.url,
  SYRUPUSDC: syrupUsdcAsset.url,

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
