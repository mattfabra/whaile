import { uiT } from '@/lib/i18n/messages';

export type PreferenceKey = 'profile' | 'horizon' | 'interests';
export interface DeclaredPreference { key: PreferenceKey; value: string; source: 'user_declared'; declaredAt: string }
export interface UserMemory { version: 1; enabled?: boolean; eyeTracking?: boolean; preferences: DeclaredPreference[]; radar: { sentiment: boolean; earnings: boolean; consentAt: string | null } }
const empty: UserMemory = { version: 1, enabled: true, eyeTracking: true, preferences: [], radar: { sentiment: false, earnings: false, consentAt: null } };
const listeners = new Set<() => void>();
const cache = new Map<string, UserMemory>();
const keyFor = (owner: string) => `whaile:declared-memory:v1:${owner}`;
/** Canonical PT values stored in local memory; UI maps via memory.choice* keys. */
const choices: Record<PreferenceKey, string[]> = {
  profile: ['Conservador', 'Moderado', 'Arrojado'],
  horizon: ['Até 1 ano', '1 a 5 anos', 'Mais de 5 anos'],
  interests: ['Tecnologia', 'Ativos reais (RWA)', 'Criptomoedas', 'Rendimentos'],
};
export const MEMORY_CHOICES = choices;
export function readUserMemory(owner: string | null | undefined): UserMemory {
  if (!owner) return empty;
  const cached = cache.get(owner);
  if (cached) return cached;
  let data = empty;
  try {
    const raw = JSON.parse(localStorage.getItem(keyFor(owner)) ?? 'null');
    if (raw?.version === 1 && Array.isArray(raw.preferences)) {
      const preferences = raw.preferences.filter((p: DeclaredPreference) => p && Object.prototype.hasOwnProperty.call(choices, p.key) && choices[p.key].includes(p.value) && p.source === 'user_declared' && Number.isFinite(Date.parse(p.declaredAt))).slice(0, 10);
      const consent = typeof raw.radar?.consentAt === 'string' && Number.isFinite(Date.parse(raw.radar.consentAt));
      data = { version: 1, enabled: raw.enabled !== false, eyeTracking: raw.eyeTracking !== false, preferences, radar: { sentiment: consent && raw.radar?.sentiment === true, earnings: consent && raw.radar?.earnings === true, consentAt: consent ? raw.radar.consentAt : null } };
    }
  } catch { /* Invalid local preferences are never injected. */ }
  cache.set(owner, data);
  return data;
}
function write(owner: string, data: UserMemory) {
  localStorage.setItem(keyFor(owner), JSON.stringify(data));
  cache.set(owner, data);
  listeners.forEach(listener => listener());
}
/** Explicit form submissions only, never inferred from conversations. */
export function declarePreferences(owner: string, values: Partial<Record<PreferenceKey, string[]>>) {
  if (!owner) throw new Error(uiT('memory.err.signInSave'));
  const preferences: DeclaredPreference[] = [];
  for (const key of Object.keys(values) as PreferenceKey[]) {
    for (const value of [...new Set(values[key] ?? [])]) {
      if (!choices[key]?.includes(value)) throw new Error(uiT('memory.err.invalid'));
      const previous = readUserMemory(owner).preferences.find(p => p.key === key && p.value === value);
      preferences.push(previous ?? { key, value, source: 'user_declared', declaredAt: new Date().toISOString() });
    }
  }
  write(owner, { ...readUserMemory(owner), preferences });
}
export function setRadarConsent(owner: string, topic: 'sentiment' | 'earnings', enabled: boolean) {
  if (!owner) throw new Error(uiT('memory.err.signInRadar'));
  const memory = readUserMemory(owner);
  write(owner, { ...memory, radar: { ...memory.radar, [topic]: enabled, consentAt: enabled ? new Date().toISOString() : memory.radar.consentAt } });
}
export function clearUserMemory(owner: string) {
  localStorage.removeItem(keyFor(owner));
  cache.set(owner, empty);
  listeners.forEach(listener => listener());
}
export function setChatPreference(owner: string, key: 'enabled' | 'eyeTracking', enabled: boolean) {
  if (!owner) throw new Error(uiT('memory.err.signInSave'));
  write(owner, { ...readUserMemory(owner), [key]: enabled });
}
export const subscribeUserMemory = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function declaredMemoryContext(owner: string | undefined) {
  const memory = readUserMemory(owner);
  return memory.enabled === false ? [] : memory.preferences.map(p => ({ key: p.key, value: p.value, source: p.source, declaredAt: p.declaredAt }));
}
