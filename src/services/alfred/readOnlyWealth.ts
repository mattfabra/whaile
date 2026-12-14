import type { UserAssetsSnapshot } from './alfredService';
import type { LiveApyRates } from '@/hooks/useLiveApyRates';
import type { AnalyticsHolding } from './portfolioAnalytics';
import { XSTOCKS } from '@/config/xstocks';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import type { PortfolioPnl } from './portfolioPnl';
import type { AppLocale } from '@/lib/i18n/locale';
import { alfredCopy, alfredLocale } from '@/lib/i18n/alfredLocale';

const stockMints = new Set(XSTOCKS.map(t => t.mint));
const dollarMints = new Set(SOLANA_KNOWN_TOKENS.filter(t => ['USDC', 'USDT', 'USDY', 'syrupUSDC'].includes(t.symbol)).map(t => t.address));
const lstMints = new Set(SOLANA_KNOWN_TOKENS.filter(t => ['bSOL', 'jitoSOL'].includes(t.symbol)).map(t => t.address));
const goldMints = new Set(SOLANA_KNOWN_TOKENS.filter(t => t.symbol === 'PAXG').map(t => t.address));
const money = (v: number, locale: AppLocale) =>
  v.toLocaleString(locale === 'en' ? 'en-US' : 'pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (v: number, locale: AppLocale) =>
  `${v.toLocaleString(locale === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: 2 })}%`;
const tradeCommand = (text: string) =>
  /\b(compre|venda|aplique|invista|execute|executar|confirmo|confirmar|troque|comprar|vender|trocar|depositar|resgatar|transferir|swap|buy|sell|invest|confirm|deposit|withdraw|transfer)\b|quero\s+(?:emprestar|aplicar|investir)|(?:i\s+want\s+to\s+(?:lend|invest|buy|sell|swap))/i.test(text);

export type SimulationProduct = 'usdy' | 'maple' | 'kamino-sol' | 'kamino-usdt' | 'bsol' | 'jitosol';
export interface SimulationRequest { amountBrl: number; months: number; products: SimulationProduct[] }
export function parseSimulationRequest(text: string): SimulationRequest | null {
  if (tradeCommand(text) || !/simul|se eu|quanto.*rend|quanto.*ganh|if i|how much.*(earn|yield)|simulate/i.test(text)) return null;
  const amount = text.match(/R\$\s*([\d.,]+)|([\d.,]+)\s*reais/i);
  const horizon = text.match(/(?:por|durante|em|for|over|in)\s+(\d+)\s*(meses|m[eê]s|anos?|dias?|months?|years?|days?)/i);
  if (!amount || !horizon) return null;
  const raw = amount[1] ?? amount[2];
  // Brazilian money notation only; reject malformed/grouped decimal values.
  if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(raw)) return null;
  const amountBrl = Number(raw.replace(/\./g, '').replace(',', '.'));
  const unit = horizon[2];
  const months = Number(horizon[1]) * (/ano|year/i.test(unit) ? 12 : /dia|day/i.test(unit) ? 12 / 365 : 1);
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
export function buildReadOnlyAnswer(
  question: string,
  snapshot: UserAssetsSnapshot | undefined,
  rates?: LiveApyRates,
  observedPnl?: PortfolioPnl | null,
  locale: AppLocale = alfredLocale(),
): string | null {
  if (tradeCommand(question)) return null;
  const simulation = parseSimulationRequest(question);
  let answer: string | null = null;
  if (simulation && rates) {
    const lines = simulation.products.map(product => {
      const apy = observedSimulationApy(product, rates);
      const result = apy === null ? null : projectYield(simulation.amountBrl, apy, simulation.months);
      return result
        ? alfredCopy(
          `${simulationProducts[product].name}, APY observado ${pct(apy ?? 0, locale)} ao ano: ganho estimado no primeiro mês ${money(result.monthly, locale)}; em 1 ano ${money(result.annual, locale)}; em ${simulation.months.toLocaleString(locale === 'en' ? 'en-US' : 'pt-BR', { maximumFractionDigits: 2 })} meses ${money(result.horizonGain, locale)} (saldo final ${money(result.finalBrl, locale)}).`,
          `${simulationProducts[product].name}, observed APY ${pct(apy ?? 0, locale)} per year: estimated gain in the first month ${money(result.monthly, locale)}; in 1 year ${money(result.annual, locale)}; in ${simulation.months.toLocaleString('en-US', { maximumFractionDigits: 2 })} months ${money(result.horizonGain, locale)} (final balance ${money(result.finalBrl, locale)}).`,
          locale,
        )
        : alfredCopy(
          `${simulationProducts[product].name}: taxa observada indisponível; não vou inventar rendimento.`,
          `${simulationProducts[product].name}: observed rate unavailable; I will not invent a yield.`,
          locale,
        );
    });
    answer = alfredCopy(
      `Simulação para ${money(simulation.amountBrl, locale)} em cada alternativa:\n\n${lines.join('\n\n')}\n\nAPY é a taxa anual efetiva. Cenário bruto com juros compostos, sem aportes ou saques, mantendo taxa, câmbio e preço do token constantes; não desconta taxas nem tributos. Não é renda mensal garantida nem recomendação. Os botões abrem apenas a revisão.`,
      `Simulation for ${money(simulation.amountBrl, locale)} in each alternative:\n\n${lines.join('\n\n')}\n\nAPY is the effective annual rate. Gross compound scenario with no deposits or withdrawals, holding rate, FX and token price constant; it does not subtract fees or taxes. Not guaranteed monthly income or a recommendation. Buttons only open review.`,
      locale,
    );
  } else if (/dolariz|dollariz|exposi[çc][ãa]o.*(?:cripto|a[çc][õo]es|crypto|stocks)|cripto.*\b(?:vs|versus)\b.*a[çc][õo]es|crypto.*\b(?:vs|versus)\b.*stocks|qual ativo.*(?:valoriz|ganh)|which asset.*(?:gain|up|appreciat)|ativo.*mais valoriz|top\s+gainer/i.test(question)) {
    if (!snapshot || snapshot.walletStatus !== 'connected') {
      answer = alfredCopy(
        'Conecte sua carteira e aguarde os saldos para conferir esta análise.',
        'Connect your wallet and wait for balances to check this analysis.',
        locale,
      );
    } else if (/valoriz|ganh|gain|appreciat|top\s+gainer/i.test(question)) {
      const pnl = observedPnl ?? snapshot.portfolioPnl;
      const ranked = (pnl?.assets ?? []).filter(a => a.pnlPct !== null && Number.isFinite(a.pnlPct) && a.pnlBrl !== null).sort((a, b) => (b.pnlPct ?? 0) - (a.pnlPct ?? 0));
      const top = ranked[0];
      answer = top && (top.pnlPct ?? 0) > 0
        ? alfredCopy(
          `${top.symbol} tem o maior ganho percentual estimado entre os ativos com base conhecida: ${pct(top.pnlPct ?? 0, locale)} (${money(top.pnlBrl ?? 0, locale)}). Base: ${pnl?.usesReference ? 'primeiro saldo observado' : 'custo registrado'}. Não é variação de 24h nem lucro realizado.${pnl?.complete ? '' : ' A comparação é parcial; faltam bases de custo de outros ativos.'}`,
          `${top.symbol} has the largest estimated percentage gain among assets with a known basis: ${pct(top.pnlPct ?? 0, locale)} (${money(top.pnlBrl ?? 0, locale)}). Basis: ${pnl?.usesReference ? 'first observed balance' : 'recorded cost'}. Not a 24h move or realized profit.${pnl?.complete ? '' : ' Comparison is partial; other assets are missing cost bases.'}`,
          locale,
        )
        : alfredCopy(
          'Não há ganho positivo comprovável com as bases de custo disponíveis. Sem custo registrado ou referência conhecida, não consigo apontar o ativo que mais valorizou.',
          'There is no verifiable positive gain with the available cost bases. Without a recorded cost or known reference, I cannot point to the top gainer.',
          locale,
        );
    } else {
      const e = snapshot.portfolioExposure;
      if (!e?.complete || e.totalUsd <= 0 || e.unknownUsd > 0 || e.usdBrl === null) {
        answer = alfredCopy(
          'A composição exata ainda está indisponível: faltam cotações ou a identificação da exposição de algumas posições. Não vou tratar dados parciais como todo o seu patrimônio.',
          'Exact composition is still unavailable: quotes or exposure identity are missing for some positions. I will not treat partial data as your full portfolio.',
          locale,
        );
      } else {
        const line = (namePt: string, nameEn: string, usd: number) =>
          alfredCopy(
            `${namePt}: ${money(usd * (e.usdBrl ?? 0), locale)} (${pct(usd / e.totalUsd * 100, locale)} da carteira).`,
            `${nameEn}: ${money(usd * (e.usdBrl ?? 0), locale)} (${pct(usd / e.totalUsd * 100, locale)} of the portfolio).`,
            locale,
          );
        answer = /dolariz|dollariz/i.test(question)
          ? alfredCopy(
            `${line('Exposição dolarizada', 'Dollar exposure', e.dollarUsd)}\nInclui stablecoins, crédito em dólar e xStocks. Cripto e ouro não entram só porque têm cotação em USD; xStocks também carregam risco de ações.`,
            `${line('Exposição dolarizada', 'Dollar exposure', e.dollarUsd)}\nIncludes stablecoins, USD credit and xStocks. Crypto and gold are not included just because they are USD-quoted; xStocks also carry equity risk.`,
            locale,
          )
          : alfredCopy(
            `${line('Cripto, incluindo staking líquido', 'Crypto, including liquid staking', e.cryptoUsd)}\n${line('Ações tokenizadas (xStocks)', 'Tokenized stocks (xStocks)', e.stocksUsd)}\nO restante corresponde a caixa, crédito em dólar ou ouro. xStocks acompanham ações, mas não são ações nem conferem direitos de acionista.`,
            `${line('Cripto, incluindo staking líquido', 'Crypto, including liquid staking', e.cryptoUsd)}\n${line('Ações tokenizadas (xStocks)', 'Tokenized stocks (xStocks)', e.stocksUsd)}\nThe rest is cash, USD credit or gold. xStocks track equities but are not shares and confer no shareholder rights.`,
            locale,
          );
      }
    }
  }
  if (answer && snapshot) verified.set(snapshot, { question, answer });
  return answer;
}

export function idleCashBriefing(valueBrl: number | null | undefined, locale: AppLocale = alfredLocale()): string | null {
  return typeof valueBrl === 'number' && Number.isFinite(valueBrl) && valueBrl > 50
    ? alfredCopy(
      `Você tem ${money(valueBrl, locale)} em stablecoins sem rendimento. USDY (Ondo) e outras opções podem ser avaliadas, com riscos e taxas, antes de qualquer confirmação.`,
      `You have ${money(valueBrl, locale)} in stablecoins earning no yield. USDY (Ondo) and other options can be reviewed, with risks and fees, before any confirmation.`,
      locale,
    )
    : null;
}
