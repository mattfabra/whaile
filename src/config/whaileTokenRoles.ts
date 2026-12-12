/**
 * Rótulo do que cada token É dentro da Whaile.
 * Usado para explicar ao usuário, em português simples, o papel do token.
 */
import { XSTOCKS } from './xstocks';

const XSTOCK_SYMBOLS = new Set(XSTOCKS.map(s => s.symbol.toUpperCase()));

const ROLES: Record<string, string> = {
  SOL: 'Solana — moeda da rede',
  USDC: 'Dólar digital',
  USDT: 'Dólar digital',
  USDY: 'Dólar Rendendo',
  SYRUPUSDC: 'Crédito Privado Americano',
  KUSDC: 'Dólar Rendendo',
  PAXG: 'Ouro Digital',
  BSOL: 'Rendimento Clássico (Staking)',
  JITOSOL: 'Rendimento Clássico (Staking)',
  MSOL: 'Rendimento Clássico (Staking)',
};

export function getWhaileTokenRole(symbol?: string): string | null {
  if (!symbol) return null;
  const sym = symbol.toUpperCase();
  if (ROLES[sym]) return ROLES[sym];
  // xStocks: company name is shown as the title — no secondary "Ação tokenizada" label.
  if (XSTOCK_SYMBOLS.has(sym)) return null;
  return null;
}
