import type { UserAssetsSnapshot } from './alfredService';
import type { LiveApyRates } from '@/hooks/useLiveApyRates';
import type { AnalyticsHolding } from './portfolioAnalytics';
import { XSTOCKS } from '@/config/xstocks';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import type { PortfolioPnl } from './portfolioPnl';

const stockMints = new Set(XSTOCKS.map(t => t.mint));
const dollarMints = new Set(SOLANA_KNOWN_TOKENS.filter(t => ['USDC', 'USDT', 'USDY', 'syrupUSDC'].includes(t.symbol)).map(t => t.address));
const lstMints = new Set(SOLANA_KNOWN_TOKENS.filter(t => ['bSOL', 'jitoSOL'].includes(t.symbol)).map(t => t.address));
const goldMints = new Set(SOLANA_KNOWN_TOKENS.filter(t => t.symbol === 'PAXG').map(t => t.address));
const money = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
const tradeCommand = (text: string) => /\b(compre|venda|aplique|invista|execute|executar|confirmo|confirmar|troque|comprar|vender|trocar|depositar|resgatar|transferir|swap)\b|quero\s+(?:emprestar|aplicar|investir)/i.test(text);

export type SimulationProduct = 'usdy' | 'maple' | 'kamino-sol' | 'kamino-usdt' | 'bsol' | 'jitosol';
export interface SimulationRequest { amountBrl: number; months: number; products: SimulationProduct[] }
export function parseSimulationRequest(text: string): SimulationRequest | null {
  if (tradeCommand(text) || !/simul|se eu|quanto.*rend|quanto.*ganh/i.test(text)) return null;
  const amount = text.match(/R\$\s*([\d.,]+)|([\d.,]+)\s*reais/i);
  const horizon = text.match(/(?:por|durante|em)\s+(\d+)\s*(meses|m[eê]s|anos?|dias?)/i);
  if (!amount || !horizon) return null;
  const raw = amount[1] ?? amount[2];
  // Brazilian money notation only; reject malformed/grouped decimal values.
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(raw)) return null;
  const amountBrl = Number(raw.replace(/\./g, '').replace(',', '.'));
  const months = Number(horizon[1]) * (/ano/i.test(horizon[2]) ? 12 : /dia/i.test(horizon[2]) ? 12 / 365 : 1);
  if (!Number.isFinite(amountBrl) || amountBrl <= 0 || amountBrl > 1e12 || months <= 0 || months > 1200) return null;
  const products: SimulationProduct[] = [];
  if (/\busdy\b/i.test(text)) products.push('usdy');
  if (/syrupusdc|maple/i.test(text)) products.push('maple');
  if (/\bbsol\b/i.test(text)) products.push('bsol');
  if (/\bjitosol\b/i.test(text)) products.push('jitosol');
  if (/kamino/i.test(text)) {
    // Never silently route ambiguous Kamino USDC into another product/market.
    if (/\busdc\b/i.test(text)) return null;
    if (!/\bsol\b/i.test(text)) products.push('kamino-usdt');
    if (!/\busdt\b/i.test(text)) products.push('kamino-sol');
  }
  return products.length ? { amountBrl, months, products } : null;
}

export const simulationProducts: Record<SimulationProduct, { name: string; token: string; path?: string }> = {
  usdy: { name: 'USDY (Ondo)', token: 'USDY', path: '/earn?tab=realyield' }, maple: { name: 'syrupUSDC', token: 'syrupUSDC' },
  bsol: { name: 'bSOL', token: 'bSOL' }, jitosol: { name: 'jitoSOL', token: 'jitoSOL' },
  'kamino-sol': { name: 'Kamino SOL', token: 'SOL', path: '/lending' },
  'kamino-usdt': { name: 'Kamino USDT', token: 'USDT', path: '/lending' },
};
export function observedSimulationApy(product: SimulationProduct, rates: LiveApyRates, now = Date.now()): number | null {
  if (!rates?.rwa || !rates.staking || !rates.lending || !rates.source) return null;
  const time = new Date(rates.fetchedAt).getTime();
  if (!Number.isFinite(time) || time <= 0 || time > now + 60_000 || now - time > 15 * 60_000) return null;
  const entries: Record<SimulationProduct, [number, string | undefined]> = {
    usdy: [rates.rwa.ondoUsdy, rates.source.ondoUsdy], maple: [rates.rwa.mapleSyrup, rates.source.mapleSyrup],
    bsol: [rates.staking.bsol, rates.source.bsol], jitosol: [rates.staking.jitosol, rates.source.jitosol],
    'kamino-sol': [rates.lending.sol, rates.source.kaminoSol], 'kamino-usdt': [rates.lending.usdt, rates.source.kaminoUsdt],
  };
  const [apy, source] = entries[product];
  return source && !/fallback/i.test(source) && Number.isFinite(apy) && apy >= 0 && apy <= 1000 ? apy : null;
}
export function projectYield(amountBrl: number, apy: number, months: number) {
  if (![amountBrl, apy, months].every(Number.isFinite) || amountBrl <= 0 || apy < 0 || months <= 0 || months > 1200) return null;
  const monthly = amountBrl * Math.expm1(Math.log1p(apy / 100) / 12);
  const horizonGain = amountBrl * Math.expm1(Math.log1p(apy / 100) * months / 12);
  const annual = amountBrl * apy / 100;
  if (![monthly, horizonGain, annual].every(Number.isFinite)) return null;
  return { monthly, annual, horizonGain, finalBrl: amountBrl + horizonGain };
}

export interface PortfolioExposure {
  complete: boolean;
  totalUsd: number;
  dollarUsd: number;
  cryptoUsd: number;
  stocksUsd: number;
  unknownUsd: number;
  usdBrl: number | null;
}
/** Dollar exposure = stablecoins, USD credit and xStocks, not gold or all USD-quoted crypto. */
export function calculateExposure(holdings: AnalyticsHolding[], usdBrl: number, coverageComplete: boolean): PortfolioExposure {
  let dollarUsd = 0, cryptoUsd = 0, stocksUsd = 0, unknownUsd = 0, totalUsd = 0;
  const complete = coverageComplete && holdings.every(h => h.valueUsd !== null && Number.isFinite(h.valueUsd) && h.valueUsd >= 0);
  for (const h of holdings) {
    if (h.valueUsd === null || !Number.isFinite(h.valueUsd) || h.valueUsd < 0) continue;
    totalUsd += h.valueUsd;
    if (stockMints.has(h.id)) { stocksUsd += h.valueUsd; dollarUsd += h.valueUsd; }
    else if (dollarMints.has(h.id) || /^rwa:(ondo-dr|maple|jupiter-earn-usdc-main)$/.test(h.id) || /^lending:USD[CT]$/.test(h.id)) dollarUsd += h.valueUsd;
    else if (h.assetClass === 'crypto' || /^staking:/.test(h.id) || lstMints.has(h.id) || h.id === 'lending:SOL') cryptoUsd += h.valueUsd;
    else if (!goldMints.has(h.id) && h.id !== 'rwa:gold') unknownUsd += h.valueUsd;
  }
  return { complete, totalUsd, dollarUsd, cryptoUsd, stocksUsd, unknownUsd, usdBrl: Number.isFinite(usdBrl) && usdBrl > 0 ? usdBrl : null };
}

const verified = new WeakMap<UserAssetsSnapshot, { question: string; answer: string }>();
export const isVerifiedReadOnlyAnswer = (text: string, snapshot: UserAssetsSnapshot | undefined, question: string) => {
  const result = snapshot && verified.get(snapshot);
  return !!result && result.question === question && result.answer === text.trim();
};

/** Exact deterministic prose only. No JSON, proposals, signing, wallet writes or execution. */
export function buildReadOnlyAnswer(question: string, snapshot: UserAssetsSnapshot | undefined, rates?: LiveApyRates, observedPnl?: PortfolioPnl | null): string | null {
  if (tradeCommand(question)) return null;
  const simulation = parseSimulationRequest(question);
  let answer: string | null = null;
  if (simulation && rates) {
    const lines = simulation.products.map(product => {
      const apy = observedSimulationApy(product, rates);
      const result = apy === null ? null : projectYield(simulation.amountBrl, apy, simulation.months);
      return result ? `${simulationProducts[product].name}, APY observado ${pct(apy ?? 0)} ao ano: ganho estimado no primeiro mês ${money(result.monthly)}; em 1 ano ${money(result.annual)}; em ${simulation.months.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} meses ${money(result.horizonGain)} (saldo final ${money(result.finalBrl)}).` : `${simulationProducts[product].name}: taxa observada indisponível; não vou inventar rendimento.`;
    });
    answer = `Simulação para ${money(simulation.amountBrl)} em cada alternativa:\n\n${lines.join('\n\n')}\n\nAPY é a taxa anual efetiva. Cenário bruto com juros compostos, sem aportes ou saques, mantendo taxa, câmbio e preço do token constantes; não desconta taxas nem tributos. Não é renda mensal garantida nem recomendação. Os botões abrem apenas a revisão.`;
  } else if (/dolariz|exposi[çc][ãa]o.*(?:cripto|a[çc][õo]es)|cripto.*\b(?:vs|versus)\b.*a[çc][õo]es|qual ativo.*(?:valoriz|ganh)|ativo.*mais valoriz/i.test(question)) {
    if (!snapshot || snapshot.walletStatus !== 'connected') answer = 'Conecte sua carteira e aguarde os saldos para conferir esta análise.';
    else if (/valoriz|ganh/i.test(question)) {
      const pnl = observedPnl ?? snapshot.portfolioPnl;
      const ranked = (pnl?.assets ?? []).filter(a => a.pnlPct !== null && Number.isFinite(a.pnlPct) && a.pnlBrl !== null).sort((a, b) => (b.pnlPct ?? 0) - (a.pnlPct ?? 0));
      const top = ranked[0];
      answer = top && (top.pnlPct ?? 0) > 0 ? `${top.symbol} tem o maior ganho percentual estimado entre os ativos com base conhecida: ${pct(top.pnlPct ?? 0)} (${money(top.pnlBrl ?? 0)}). Base: ${pnl?.usesReference ? 'primeiro saldo observado' : 'custo registrado'}. Não é variação de 24h nem lucro realizado.${pnl?.complete ? '' : ' A comparação é parcial; faltam bases de custo de outros ativos.'}` : 'Não há ganho positivo comprovável com as bases de custo disponíveis. Sem custo registrado ou referência conhecida, não consigo apontar o ativo que mais valorizou.';
    } else {
      const e = snapshot.portfolioExposure;
      if (!e?.complete || e.totalUsd <= 0 || e.unknownUsd > 0 || e.usdBrl === null) answer = 'A composição exata ainda está indisponível: faltam cotações ou a identificação da exposição de algumas posições. Não vou tratar dados parciais como todo o seu patrimônio.';
      else {
        const line = (name: string, usd: number) => `${name}: ${money(usd * (e.usdBrl ?? 0))} (${pct(usd / e.totalUsd * 100)} da carteira).`;
        answer = /dolariz/i.test(question) ? `${line('Exposição dolarizada', e.dollarUsd)}\nInclui stablecoins, crédito em dólar e xStocks. Cripto e ouro não entram só porque têm cotação em USD; xStocks também carregam risco de ações.` : `${line('Cripto, incluindo staking líquido', e.cryptoUsd)}\n${line('Ações tokenizadas (xStocks)', e.stocksUsd)}\nO restante corresponde a caixa, crédito em dólar ou ouro. xStocks acompanham ações, mas não são ações nem conferem direitos de acionista.`;
      }
    }
  }
  if (answer && snapshot) verified.set(snapshot, { question, answer });
  return answer;
}

export function idleCashBriefing(valueBrl: number | null | undefined): string | null {
  return typeof valueBrl === 'number' && Number.isFinite(valueBrl) && valueBrl > 50
    ? `Você tem ${money(valueBrl)} em stablecoins sem rendimento. USDY (Ondo) e outras opções podem ser avaliadas, com riscos e taxas, antes de qualquer confirmação.` : null;
}