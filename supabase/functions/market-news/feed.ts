import { XMLParser } from 'npm:fast-xml-parser@4.5.3';

const parser = new XMLParser({ ignoreAttributes: false, processEntities: false });
const text = (value: unknown): string => {
  const raw = typeof value === 'string' ? value : typeof value === 'object' && value !== null ? String((value as Record<string, unknown>)['#text'] ?? '') : '';
  return raw.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
};

export function parseNewsFeed(xml: string, now = Date.now()) {
  const root = parser.parse(xml);
  const items = root?.rss?.channel?.item;
  const list = Array.isArray(items) ? items : items ? [items] : [];
  const seen = new Set<string>();
  return list.flatMap((item) => {
    const title = text(item.title);
    const source = text(item.source);
    const url = text(item.link);
    const stamp = Date.parse(text(item.pubDate));
    if (!title || !source || !Number.isFinite(stamp) || stamp > now + 300_000 || now - stamp > 7 * 86400_000 || seen.has(url)) return [];
    try {
      if (new URL(url).protocol !== 'https:') return [];
    } catch { return []; }
    seen.add(url);
    return [{ id: url, title, summary: '', imageUrl: '', source, date: new Date(stamp).toISOString(), sentiment: 'neutral' as const, url }];
  }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 8);
}