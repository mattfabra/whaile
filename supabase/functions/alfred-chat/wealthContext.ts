/** Numeric grounding only; never accepts free-form financial instructions. */
export function formatWealthContext(raw: unknown): string {
  const unavailable = '\n\nANÁLISE PATRIMONIAL DETERMINÍSTICA (WEALTH ADVISOR): indisponível ou inválida. Não inventar valores, alocação, concentração ou caixa ocioso.';
  if (!raw || typeof raw !== 'object') return unavailable;
  const a = raw as Record<string, any>;
  const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const optional = (v: unknown) => v === null || finite(v);
  const keys = ['crypto', 'rwa', 'stables', 'yield'];
  if (a.version !== 1 || typeof a.complete !== 'boolean' || !finite(a.totalUsd) || !optional(a.totalBrl) || !Array.isArray(a.classes) || a.classes.length !== 4 || !a.idleCash || !a.concentration) return unavailable;
  if (!keys.every(k => a.classes.filter((c: any) => c?.key === k).length === 1) || !a.classes.every((c: any) => finite(c.valueUsd) && optional(c.valueBrl) && optional(c.pct) && (c.pct === null || c.pct <= 100))) return unavailable;
  const close = (x: number, y: number) => Math.abs(x - y) <= Math.max(1e-6, Math.abs(y) * 1e-8);
  if (!close(a.classes.reduce((s: number, c: any) => s + c.valueUsd, 0), a.totalUsd)) return unavailable;
  if (a.complete && a.totalUsd > 0 && !a.classes.every((c: any) => finite(c.pct) && close(c.pct, c.valueUsd / a.totalUsd * 100))) return unavailable;
  if (!a.complete && a.classes.some((c: any) => c.pct !== null)) return unavailable;
  const cash = a.idleCash, concentration = a.concentration;
  const stable = a.classes.find((c: any) => c.key === 'stables');
  if (!finite(cash.valueUsd) || !optional(cash.valueBrl) || !optional(cash.pct) || !close(cash.valueUsd, stable.valueUsd) || cash.pct !== stable.pct || cash.valueBrl !== stable.valueBrl) return unavailable;
  const fx = a.totalBrl !== null && a.totalUsd > 0 ? a.totalBrl / a.totalUsd : null;
  if (a.totalBrl !== null && !close(a.classes.reduce((s: number, c: any) => s + (c.valueBrl ?? 0), 0), a.totalBrl)) return unavailable;
  if (fx !== null && !a.classes.every((c: any) => finite(c.valueBrl) && close(c.valueBrl, c.valueUsd * fx))) return unavailable;
  if (cash.annualRateMin !== 4.5 || cash.annualRateMax !== 5 || !finite(cash.potentialAnnualUsdMin) || !finite(cash.potentialAnnualUsdMax) || !close(cash.potentialAnnualUsdMin, cash.valueUsd * .045) || !close(cash.potentialAnnualUsdMax, cash.valueUsd * .05)) return unavailable;
  if (!optional(cash.potentialAnnualBrlMin) || !optional(cash.potentialAnnualBrlMax) || (fx !== null && (!finite(cash.potentialAnnualBrlMin) || !finite(cash.potentialAnnualBrlMax) || !close(cash.potentialAnnualBrlMin, cash.potentialAnnualUsdMin * fx) || !close(cash.potentialAnnualBrlMax, cash.potentialAnnualUsdMax * fx)))) return unavailable;
  if (cash.hasIdleCashAlert !== (cash.valueBrl !== null && cash.valueBrl > 50)) return unavailable;
  if (!optional(concentration.largestPct) || !optional(concentration.hhi) || (concentration.largestPct !== null && concentration.largestPct > 100) || (concentration.hhi !== null && concentration.hhi > 10000) || (!a.complete && (concentration.largestPct !== null || concentration.hhi !== null))) return unavailable;
  const level = concentration.largestPct === null ? 'unavailable' : concentration.largestPct > 50 + 1e-10 ? 'high' : concentration.largestPct > 30 + 1e-10 ? 'moderate' : 'balanced';
  if (concentration.level !== level) return unavailable;
  const number = (v: number | null) => v === null ? 'indisponível' : v.toLocaleString('pt-BR', { maximumFractionDigits: 8 });
  const label: Record<string, string> = { crypto: 'Criptomoedas', rwa: 'Ativos reais', stables: 'Stablecoins sem rendimento na carteira', yield: 'Posições em rendimento' };
  const largest = typeof concentration.largestAsset === 'string' ? concentration.largestAsset.replace(/[^\p{L}\p{N} .:/()-]/gu, '').slice(0, 80) : 'indisponível';
  return '\n\nANÁLISE PATRIMONIAL DETERMINÍSTICA (WEALTH ADVISOR)\n' +
    `Cobertura: ${a.complete ? 'completa' : 'incompleta, somente valores conhecidos; não informar percentuais ou concentração'}. Patrimônio bruto (não desconta dívidas), não é P/L. Total USD ${number(a.totalUsd)}; BRL ${number(a.totalBrl)}.\n` +
    a.classes.map((c: any) => `${label[c.key]}: USD ${number(c.valueUsd)}; BRL ${number(c.valueBrl)}; ${number(c.pct)}%.`).join('\n') +
    `\nCaixa ocioso: USD ${number(cash.valueUsd)}; BRL ${number(cash.valueBrl)}; ${number(cash.pct)}%; alerta > R$ 50: ${cash.hasIdleCashAlert ? 'sim' : 'não'}.` +
    `\nCenário hipotético USDY 4,5–5% a.a.: anual USD ${number(cash.potentialAnnualUsdMin)} a ${number(cash.potentialAnnualUsdMax)}; BRL ${number(cash.potentialAnnualBrlMin)} a ${number(cash.potentialAnnualBrlMax)}. Bruto, antes de taxas/impostos e variação cambial; não é taxa atual, rendimento obtido ou promessa.` +
    `\nConcentração: ${level}; maior ativo ${largest}, ${number(concentration.largestPct)}%; HHI ${number(concentration.hhi)} na escala 0–10.000. Não é medida completa de risco.` +
    '\nFiscal: eventual isenção de alienações até R$ 35.000/mês (art. 35 Lei 8.981/95) é condicional ao ativo/enquadramento, não universal nem automaticamente aplicável a xStocks, aplicações no exterior ou rendimentos (Lei 14.754/2023). IN 1.888/2019 e DeCripto IN 2.291/2025 tratam obrigações de informação; não confundir com isenção. Não há apuração de vendas mensais ou impostos neste snapshot. Consulte profissional habilitado.';
}