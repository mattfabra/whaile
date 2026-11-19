import { describe, it, expect } from 'vitest';
import { boundedLiveHistory, chronologicalPage, CHAT_PAGE_SIZE } from '@/services/alfred/chatHistory';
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
});
