import type { UserAssetsSnapshot } from './alfredService';
import { isVerifiedReadOnlyAnswer } from './readOnlyWealth';

export const NUMERIC_GROUNDING_REPLACEMENT = 'Não consegui conferir os números desta resposta com os dados atuais da sua carteira. Por segurança, não vou apresentar valores não comprovados. Você pode consultar o diagnóstico patrimonial ou tentar novamente após a atualização dos saldos.';
export const isPortfolioQuestion = (text: string) => /(?:minha|meu|sua|seu)\s+(?:carteira|saldo|patrim[oô]nio|portf[oó]lio|rendimento|lucro|preju[ií]zo)|quanto (?:tenho|ganhei|rendeu)|composi[çc][ãa]o|aloca[çc][ãa]o|caixa ocioso|dinheiro parado|concentra[çc][ãa]o|p\/?l\b/i.test(text);
export const hasOperationPayload = (text: string) => /["']type["']\s*:\s*["'](?:confirmation_required|conditional_order|cancel_order|withdraw_funds|connect_whatsapp|disconnect_whatsapp)/i.test(text);
type Claim = { value: number; unit: 'brl' | 'usd' | 'pct' | 'qty'; precision: number };
function parseNumber(text: string) {
  const compact = text.replace(/\s/g, '');
  const decimal = compact.includes(',') ? compact.replace(/\./g, '').replace(',', '.') : /^[-+]?\d{1,3}(?:\.\d{3})+$/.test(compact) ? compact.replace(/\./g, '') : compact;
  return Number(decimal);
}
function claims(text: string): Claim[] {
  const output: Claim[] = [];
  const pattern = /((?:[-+−]\s*)?(?:R\$|US\$|USD|BRL|\$)\s*[-+−]?\s*\d(?:[\d.,]*\d)?|[-+−]?\s*\d(?:[\d.,]*\d)?\s*(?:%|reais|d[oó]lares))/gi;
  for (const match of text.matchAll(pattern)) {
    const raw = match[0].replace(/−/g, '-');
    const unit = /%/.test(raw) ? 'pct' : /R\$|BRL|reais/i.test(raw) ? 'brl' : 'usd';
    const digits = raw.replace(/R\$|US\$|USD|BRL|\$|%|reais|d[oó]lares|\s/gi, '');
    const fraction = digits.includes(',') ? digits.split(',')[1]?.length ?? 0 : /^[-+]?\d{1,3}(?:\.\d{3})+$/.test(digits) ? 0 : digits.split('.')[1]?.length ?? 0;
    output.push({ value: parseNumber(digits), unit, precision: Math.min(fraction, 8) });
  }
  return output;
}
const matches = (claim: Claim, expected: Array<number | null | undefined>) => expected.some(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v - claim.value) <= .5 * 10 ** -claim.precision + 1e-8);

/** Conservative read-only guard. Operations remain byte-for-byte outside this path. */
export function checkNumericGrounding(text: string, snapshot: UserAssetsSnapshot | undefined, question = ''): { valid: boolean; checked: number; reason?: string } {
  if (isVerifiedReadOnlyAnswer(text, snapshot, question)) return { valid: true, checked: 1 };
  if (hasOperationPayload(text)) return { valid: true, checked: 0 };
  const personal = isPortfolioQuestion(question) || isPortfolioQuestion(text);
  if (!personal) return { valid: true, checked: 0 };
  let checked = 0;
  const analytics = snapshot?.portfolioAnalytics;
  const pnl = snapshot?.portfolioPnl;
  // Decimal punctuation must not split a monetary claim into separate sentences.
  const lines = text.replace(/\*\*|__/g, '').split(/\n+|(?<=[.!?])\s+(?=[A-ZÀ-Ú])/u);
  for (const line of lines) {
    // Unsupported shorthand cannot silently become a smaller grounded number.
    if (/\d[\d.,]*\s*(?:mil|milh[õo]es|milh[ãa]o|bilh[õo]es|bilh[ãa]o)\b/i.test(line)) return { valid: false, checked, reason: 'unsupported_numeric_shorthand' };
    const cited = claims(line);
    // Verify quantities of canonical holdings too, even when no currency is written.
    const quantityClaims = [...line.matchAll(/([-+]?\d(?:[\d.,]*\d)?)\s+(?:de\s+)?([a-z][a-z0-9]*)\b/gi)];
    for (const quantity of quantityClaims) {
      const symbol = quantity[2];
      const token = snapshot?.tokens.find(t => t.symbol?.toLowerCase() === symbol.toLowerCase());
      const expected = symbol.toUpperCase() === 'SOL' ? snapshot?.solBalance : token?.amount;
      if (token || symbol.toUpperCase() === 'SOL') {
        const stated = parseNumber(quantity[1]); const dec = (quantity[1].split(/[.,]/)[1]?.length ?? 0);
        if (expected === undefined) continue;
        if (Math.abs(stated - expected) > Math.max(.5 * 10 ** -Math.min(dec, 8) + 1e-8, Math.abs(expected) * .005)) return { valid: false, checked, reason: 'quantity_mismatch' };
        checked++;
      }
    }
    if (!cited.length) continue;
    // Non-personal legal limits / clearly labeled hypothetical scenarios aren't account balances.
    if (/isen[çc][ãa]o|lei\s|fiscal|tribut|R\$\s*35[.,]000/i.test(line) && !/seu|sua|voc[eê]/i.test(line)) continue;
    if (/hipot[eé]tic|cen[aá]rio|simula[çc][ãa]o|potencial|ilustrativ/i.test(line)) {
      const cash = analytics?.idleCash;
      for (const claim of cited) {
        const candidates = claim.unit === 'pct' ? [cash?.annualRateMin, cash?.annualRateMax]
          : claim.unit === 'brl' ? [cash?.potentialAnnualBrlMin, cash?.potentialAnnualBrlMax]
          : [cash?.potentialAnnualUsdMin, cash?.potentialAnnualUsdMax];
        if (!matches(claim, candidates)) return { valid: false, checked, reason: 'unverified_projection' };
        checked++;
      }
      continue;
    }
    let lenient = false;
    let expected: Record<'brl' | 'usd' | 'pct' | 'qty', Array<number | null | undefined>> = { brl: [], usd: [], pct: [], qty: [] };
    const classKey = /criptomoedas|classe cripto/i.test(line) ? 'crypto' : /ativos reais|classe rwa|a[çc][õo]es tokenizadas/i.test(line) ? 'rwa' : /em rendimento|classe yield/i.test(line) ? 'yield' : /caixa|stablecoins|dinheiro parado/i.test(line) ? 'stables' : null;
    const cl = analytics?.classes.find(c => c.key === classKey);
    if (/p\/?l|lucro|preju[ií]zo/i.test(line) && !/apy|estimad/i.test(line)) {
      const asset = pnl?.assets.find(a => new RegExp(`\\b${a.symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(line));
      expected = { brl: asset ? [asset.pnlBrl] : pnl?.complete ? [pnl.totalBrl] : [], usd: [], pct: asset ? [asset.pnlPct] : pnl?.complete ? [pnl.totalPct] : [], qty: [] };
    } else if (/concentra|maior (?:ativo|peso)/i.test(line)) {
      expected.pct = analytics?.complete ? [analytics.concentration.largestPct] : [];
    } else if (cl) {
      expected = { brl: [cl.valueBrl], usd: [cl.valueUsd], pct: analytics?.complete ? [cl.pct] : [], qty: [] };
    } else if (/total|patrim[oô]nio|portf[oó]lio|carteira.*(?:vale|valor)|saldo.*carteira/i.test(line)) {
      expected.brl = [snapshot?.portfolioTotals?.totalBrl]; expected.usd = [snapshot?.portfolioTotals?.totalUsd];
    } else {
      lenient = true;
      for (const t of snapshot?.tokens ?? []) {
        if (t.symbol && new RegExp(`\\b${t.symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(line)) {
          const costAsset = pnl?.assets.find(a => a.id === t.mint);
          const tk = t as { valueBrl?: number; valueUsd?: number; priceBrl?: number; priceUsd?: number };
          expected.brl.push(costAsset?.currentBrl, tk.valueBrl, tk.priceBrl);
          expected.usd.push(tk.valueUsd, tk.priceUsd);
        }
      }
      for (const position of [...(snapshot?.positions?.staking ?? []), ...(snapshot?.positions?.rwa ?? []), ...(snapshot?.positions?.lending ?? [])]) {
        const p = position as { asset?: string; token?: string; type?: string; valueBrl?: number; valueUsd?: number; currentValueBrl?: number; currentValueUsd?: number; earningsBrl?: number; earningsUsd?: number; yieldBrl?: number; yieldUsd?: number; apy?: number };
        const name = p.asset ?? p.token ?? (p.type === 'premium' ? 'jitoSOL' : 'bSOL');
        if (!line.toLowerCase().includes(name.toLowerCase())) continue;
        const earned = /rendeu|rendimento acumulado|ganho acumulado/i.test(line);
        expected.brl.push(earned ? p.earningsBrl ?? p.yieldBrl : p.valueBrl ?? p.currentValueBrl);
        expected.usd.push(earned ? p.earningsUsd ?? p.yieldUsd : p.valueUsd ?? p.currentValueUsd);
        expected.pct.push(p.apy);
      }
    }
    for (const claim of cited) {
      // Holdings without a known reference (e.g. SOL value, market prices) are not proof of invention.
      if (lenient && !expected[claim.unit].some(v => typeof v === 'number' && Number.isFinite(v))) continue;
      if (!matches(claim, expected[claim.unit]) && !expected[claim.unit].some(v => typeof v === 'number' && Math.abs(v - claim.value) <= Math.abs(v) * .01)) return { valid: false, checked, reason: 'snapshot_mismatch_or_missing' };
      checked++;
    }
  }
  return { valid: true, checked };
}

/** Never blocks a whole answer: drops only sentences with numbers that conflict with a loaded snapshot. */
export function groundPortfolioResponse(text: string, snapshot: UserAssetsSnapshot | undefined, question: string) {
  if (!snapshot || snapshot.walletStatus !== 'connected' || checkNumericGrounding(text, snapshot, question).valid) return text;
  let removed = 0;
  const kept = text.split('\n').map(paragraph => paragraph.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ú*])/u)
    .filter(sentence => { const ok = checkNumericGrounding(sentence, snapshot, question).valid; if (!ok) removed++; return ok; })
    .join(' ')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!removed || kept.replace(/[^\p{L}]/gu, '').length < 40) return text;
  return `${kept}\n\nOs valores exatos estão no diagnóstico patrimonial.`;
}
