import { describe, it, expect } from 'vitest';
import { boundedLiveHistory, chronologicalPage, CHAT_PAGE_SIZE } from '@/services/alfred/chatHistory';
describe('bounded history', () => {
  it('loads exactly the most recent 30 in chronological order', () => {
    expect(CHAT_PAGE_SIZE).toBe(30);
    const rows = Array.from({ length: 31 }, (_, i) => 100 - i);
    const page = chronologicalPage(rows);
    expect(page).toHaveLength(30);
    expect(page[0]).toBe(71);
    expect(page.at(-1)).toBe(100);
  });
  it('keeps memory bounded after a thousand messages without losing recent context', () => {
    const page = boundedLiveHistory(Array.from({ length: 1000 }, (_, i) => i));
    expect(page).toHaveLength(30);
    expect(page.slice(-10)).toEqual([990, 991, 992, 993, 994, 995, 996, 997, 998, 999]);
  });
});