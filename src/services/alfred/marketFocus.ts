import { SWAP_TOKEN_CATALOG } from '@/config/swapTokenCatalog';
import { XSTOCKS } from '@/config/xstocks';
import { parseSimulationRequest, type SimulationRequest } from './readOnlyWealth';
import { resolveThemeBasket, type ThemeBasketDefinition } from '@/lib/theme/themeBasketCatalog';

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
export type ChatVisual =
  | { kind: 'simulation'; request: SimulationRequest }
  | { kind: 'compare'; symbols: [string, string] }
  | { kind: 'apy' }
  | { kind: 'wealth' }
  | { kind: 'rebalance' }
  | { kind: 'idle' }
  | { kind: 'macro' }
  | { kind: 'theme_basket'; theme: ThemeBasketDefinition };

const isOperation = (t: string) => /confirmation_required|fromAmount|preparei|assinar|confirme|transação enviada/i.test(t);

/** Presentation only: picks an extra visual card for the latest completed answer. */
export function detectChatVisual(userText: string, assistantText: string): ChatVisual | null {
  if (isOperation(assistantText)) return null;
  const u = userText;
  const simulation = parseSimulationRequest(u);
  if (simulation) return { kind: 'simulation', request: simulation };
  // Só abre cesta com intenção explícita (não confundir com cotação de um ativo).
  const wantsBasket =
    /\b(?:cesta|basket|montar\s+(?:uma\s+)?carteira|alocar\s+em|bullish\s+em|tema\s+de|exposto\s+a)\b/i.test(u) ||
    (/\b(?:investir|comprar|alocar)\b/i.test(u) &&
      /\b(?:ia|ai|chips?|tesla|defi|big\s*tech|semicondut)\b/i.test(u));
  if (wantsBasket) {
    const theme = resolveThemeBasket(u, assistantText);
    if (theme) return { kind: 'theme_basket', theme };
  }
  if (/rebalance|rebalancea|diversific|take ?profit|realizar lucro|concentra[çc][ãa]o/i.test(u)) return { kind: 'rebalance' };
  if (/dinheiro parado|caixa (?:ocioso|parado)|otimizar.*(?:patrim|carteira|lucro)|onde (?:investir|aplicar)|o que fa[çc]o com.*(?:usdc|caixa|dinheiro)/i.test(u)) return { kind: 'idle' };
  if (/carteira|patrim[oô]nio|aloca[çc][ãa]o|composi[çc][ãa]o|rebalance|dinheiro parado|caixa ocioso|concentra[çc][ãa]o/i.test(u)) return { kind: 'wealth' };
  if (/compar|\bvs\.?\b|versus|ou .*melhor|diferen[çc]a entre/i.test(u)) {
    const found = assets.filter(a => mentions(u, a)).map(a => a.symbol);
    const unique = [...new Set(found)];
    if (unique.length === 2) return { kind: 'compare', symbols: [unique[0], unique[1]] };
  }
  if (/medo|gan[aâ]ncia|fear|greed|term[oô]metro|d[oó]lar hoje|cota[çc][ãa]o do d[oó]lar|humor do mercado|sentimento.*mercado|como est[aá] o mercado|mercado hoje|panorama.*mercado|macro/i.test(u)) return { kind: 'macro' };
  if (/renda real|apy|taxas? de rendimento|quanto rende|rendimentos?|usdy|syrup/i.test(u) && !/simul/i.test(u)) return { kind: 'apy' };
  return null;
}
