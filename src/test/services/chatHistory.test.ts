import { beforeEach, describe, it, expect } from 'vitest';
import { boundedLiveHistory, chronologicalPage, CHAT_PAGE_SIZE, readChatSession, writeChatSession, mergeChatHistory } from '@/services/alfred/chatHistory';
beforeEach(() => sessionStorage.clear());
describe('bounded history', () => {
  it('loads exactly the most recent 12 in chronological order', () => {
    expect(CHAT_PAGE_SIZE).toBe(12);
    const page = chronologicalPage(Array.from({ length: 13 }, (_, i) => 100 - i));
    expect(page).toHaveLength(12);
    expect(page[0]).toBe(89);
    expect(page.at(-1)).toBe(100);
  });
  it('keeps only 12 messages on screen after a thousand messages, keeping the latest ten', () => {
    const page = boundedLiveHistory(Array.from({ length: 1000 }, (_, i) => i));
    expect(page).toHaveLength(12);
    expect(page.slice(-10)).toEqual([990, 991, 992, 993, 994, 995, 996, 997, 998, 999]);
  });
  it('restores sent messages on remount with dates, scoped to the owner', () => {
    const message = { id: 'local-1', role: 'user' as const, content: 'Como está minha carteira?', timestamp: new Date('2026-11-22T01:00:00Z') };
    writeChatSession('user:one', [message]);
    expect(readChatSession('user:one')).toEqual([message]);
    expect(readChatSession('user:two')).toEqual([]);
  });
  it('never restores in-flight assistant bubbles or execution data', () => {
    const timestamp = new Date();
    writeChatSession('one', [{ id: '1', role: 'user', content: 'Oi', timestamp }, { id: '2', role: 'assistant', content: 'Parcial', timestamp, isStreaming: true }]);
    expect(readChatSession('one')).toHaveLength(1);
    expect(Object.keys(readChatSession('one')[0])).toEqual(['id', 'role', 'content', 'timestamp']);
  });
  it('preserves a newly sent local message while remote history catches up, without duplicates', () => {
    const remote = [{ id: 'remote', role: 'assistant' as const, content: 'Olá', timestamp: new Date('2026-11-22T01:00:00Z') }];
    const local = [{ ...remote[0], id: 'local' }, { id: 'new', role: 'user' as const, content: 'Bitcoin?', timestamp: new Date('2026-11-22T01:01:00Z') }];
    expect(mergeChatHistory(remote, local).map(m => m.id)).toEqual(['remote', 'new']);
  });
  it('honors an explicit local clear', () => {
    writeChatSession('one', [{ id: '1', role: 'user', content: 'Oi', timestamp: new Date() }]);
    writeChatSession('one', []);
    expect(readChatSession('one')).toEqual([]);
  });
});
