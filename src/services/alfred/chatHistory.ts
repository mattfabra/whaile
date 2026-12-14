export const CHAT_PAGE_SIZE = 12;
export function chronologicalPage<T>(rowsDescending: T[]): T[] {
  return rowsDescending.slice(0, CHAT_PAGE_SIZE).reverse();
}
export function boundedLiveHistory<T>(messages: T[]): T[] {
  return messages.slice(-CHAT_PAGE_SIZE);
}

import type { BankerContext } from '@/lib/banker/bankerContext';

export interface CachedChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
  bankerContext?: BankerContext;
}
const SESSION_PREFIX = 'whaile:web-chat:v1:';
// Cache presentation only. Never store or restore confirmations or execution state.
export function readChatSession(owner: string | null): CachedChatMessage[] {
  if (!owner) return [];
  try {
    const rows: unknown = JSON.parse(sessionStorage.getItem(SESSION_PREFIX + owner) || '[]');
    if (!Array.isArray(rows)) return [];
    return boundedLiveHistory(rows.filter(row => row && typeof row.id === 'string' &&
      (row.role === 'user' || row.role === 'assistant') && typeof row.content === 'string' &&
      Number.isFinite(new Date(row.timestamp).getTime())).map(row => ({
        id: row.id,
        role: row.role,
        content: row.content,
        timestamp: new Date(row.timestamp),
        bankerContext: row.bankerContext && typeof row.bankerContext === 'object'
          ? row.bankerContext as BankerContext
          : undefined,
      })));
  } catch { return []; }
}
export function writeChatSession(owner: string | null, messages: CachedChatMessage[]) {
  if (!owner) return;
  try {
    sessionStorage.setItem(SESSION_PREFIX + owner, JSON.stringify(boundedLiveHistory(
      messages.filter(m => !m.isStreaming && m.content.trim()).map(m => ({
        id: m.id,
        role: m.role,
        content: m.content,
        timestamp: m.timestamp,
        ...(m.bankerContext ? { bankerContext: m.bankerContext } : {}),
      })),
    )));
  } catch { /* Storage may be blocked; remote history remains unchanged. */ }
}
export function mergeChatHistory(remote: CachedChatMessage[], local: CachedChatMessage[]): CachedChatMessage[] {
  const lastRemote = remote.at(-1)?.timestamp.getTime() ?? 0;
  const pending = local.filter(m => m.timestamp.getTime() > lastRemote &&
    !remote.some(r => r.role === m.role && r.content === m.content));
  return boundedLiveHistory([...remote, ...pending]);
}