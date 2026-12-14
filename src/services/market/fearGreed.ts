import { uiT } from '@/lib/i18n/messages';

export interface FearGreedSample { value: number; at: number }
export function fearGreedLabel(v: number) {
  return v <= 24 ? uiT('fearGreed.extremeFear')
    : v <= 44 ? uiT('fearGreed.fear')
      : v <= 55 ? uiT('fearGreed.neutral')
        : v <= 75 ? uiT('fearGreed.greed')
          : uiT('fearGreed.extremeGreed');
}
export function parseFearGreed(payload: unknown): FearGreedSample[] {
  if (!payload || typeof payload !== 'object' || !('data' in payload) || !Array.isArray(payload.data)) return [];
  return payload.data.flatMap(row => {
    if (!row || row.value == null || row.timestamp == null || row.value === '' || row.timestamp === '') return [];
    const value = Number(row.value), at = Number(row.timestamp) * 1000;
    return Number.isInteger(value) && value >= 0 && value <= 100 && Number.isFinite(at) && at > 0 && at <= Date.now() + 60_000 ? [{ value, at }] : [];
  }).sort((a, b) => b.at - a.at);
}
export function historicalSentiment(samples: FearGreedSample[], days: number) {
  if (!samples[0]) return undefined;
  const target = samples[0].at - days * 86_400_000;
  return samples.find(s => Math.abs(s.at - target) < 12 * 3_600_000);
}
let cache: { at: number; samples: FearGreedSample[] } | undefined;
let pending: Promise<FearGreedSample[]> | undefined;
export function loadFearGreed(): Promise<FearGreedSample[]> {
  if (cache && Date.now() - cache.at < 600_000) return Promise.resolve(cache.samples);
  if (pending) return pending;
  pending = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('https://api.alternative.me/fng/?limit=31', { signal: controller.signal });
      if (!response.ok) throw new Error(uiT('fearGreed.unavailable'));
      const samples = parseFearGreed(await response.json());
      if (samples.length) cache = { at: Date.now(), samples };
      return samples;
    } finally { clearTimeout(timer); pending = undefined; }
  })();
  return pending;
}
export function sentimentPoint(v: number, radius = 86) {
  const angle = Math.PI * (1 - Math.max(0, Math.min(100, v)) / 100);
  return { x: 110 + radius * Math.cos(angle), y: 106 - radius * Math.sin(angle) };
}
