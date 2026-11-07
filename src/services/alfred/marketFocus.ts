import { SWAP_TOKEN_CATALOG } from '@/config/swapTokenCatalog';
import { XSTOCKS } from '@/config/xstocks';

const assets = [
  { symbol: 'SOL', names: ['solana'] }, { symbol: 'BTC', names: ['bitcoin', 'wbtc'] },
  { symbol: 'ETH', names: ['ethereum', 'weth'] }, { symbol: 'USDC', names: [] },
  { symbol: 'USDT', names: [] }, { symbol: 'JUP', names: ['jupiter'] },
  { symbol: 'BONK', names: [] }, { symbol: 'RAY', names: ['raydium'] },
  { symbol: 'PYTH', names: [] }, { symbol: 'RNDR', names: ['render'] },
  ...SWAP_TOKEN_CATALOG.map(t => ({ symbol: t.symbol, names: [t.name, ...(t.symbol === 'wNEAR' ? ['near'] : [])] })),
  ...XSTOCKS.map(t => ({ symbol: t.symbol, names: [t.ticker, t.name] })),
];
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mentions = (text: string, asset: typeof assets[number]) =>
  [asset.symbol, ...asset.names].some(n => new RegExp(`(?:^|[^a-z0-9])${escape(n)}(?=$|[^a-z0-9])`, 'i').test(text));

/** Presentation only: never infer an operation or mint from model prose. */
export function detectMarketFocus(userText: string, assistantText: string): string | null {
  if (/confirmation_required|fromAmount|preparei|assinar|confirme|transação enviada/i.test(assistantText)) return null;
  if (!/cota[çc][ãa]o|pre[çc]o|an[aá]lis|resumo|vale|mercado|subiu|caiu|risco|tese|quanto.*(?:custa|est[aá])/i.test(`${userText} ${assistantText}`)) return null;
  const requested = assets.filter(a => mentions(userText, a));
  const focus = requested.length === 1 ? requested : assets.filter(a => mentions(assistantText, a));
  return focus.length === 1 && mentions(assistantText, focus[0]) ? focus[0].symbol : null;
}