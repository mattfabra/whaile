import { fetchCryptoNews, isRealNewsArticle, type ProcessedNewsArticle } from '@/services/crypto/cryptoNewsApi';
import { loadFearGreed, type FearGreedSample } from '@/services/market/fearGreed';
import { XSTOCKS } from '@/config/xstocks';
import type { UserMemory } from './userMemoryService';
export interface EventRadar { sentiment: FearGreedSample | null; earnings: Array<ProcessedNewsArticle & { symbol: string }>; unavailable: string[] }
export const isExtremeSentiment = (value: number) => Number.isFinite(value) && (value <= 24 || value >= 76);
export function relevantEarnings(articles: ProcessedNewsArticle[], now = Date.now()) {
  return articles.filter(a => isRealNewsArticle(a) && /earnings|quarterly results|financial results|resultados trimestrais|balan[çc]o|lucro trimestral/i.test(`${a.title} ${a.summary}`) && Date.parse(a.date) <= now && now - Date.parse(a.date) <= 7 * 86400000);
}
/** Read-only and session-scoped, runs only after explicit topic consent. No scheduled notifications. */
export async function loadEventRadar(
  memory: UserMemory,
  tokens: Array<{ mint: string; amount: number }>,
  lang: 'pt' | 'en' = 'pt',
): Promise<EventRadar> {
  const result: EventRadar = { sentiment: null, earnings: [], unavailable: [] };
  await Promise.all([
    memory.radar.sentiment ? (async () => {
      try {
        const sample = (await loadFearGreed())[0];
        if (!sample || Date.now() - sample.at > 2 * 86400000) { result.unavailable.push('Sentimento sem leitura recente.'); return; }
        if (isExtremeSentiment(sample.value)) result.sentiment = sample;
      } catch { result.unavailable.push('Sentimento indisponível no momento.'); }
    })() : Promise.resolve(),
    memory.radar.earnings ? (async () => {
      const held = XSTOCKS.filter(x => tokens.some(t => t.mint === x.mint && Number.isFinite(t.amount) && t.amount > 0)).slice(0, 3);
      if (!held.length) { result.unavailable.push('Nenhuma xStock identificada na carteira.'); return; }
      const groups = await Promise.all(held.map(async x => relevantEarnings(await fetchCryptoNews(x.symbol, lang)).map(a => ({ ...a, symbol: x.symbol }))));
      result.earnings = groups.flat().slice(0, 6);
      if (!result.earnings.length) result.unavailable.push('Sem notícias recentes de resultados verificadas para as ações acompanhadas.');
    })() : Promise.resolve(),
  ]);
  return result;
}