export const CHAT_PAGE_SIZE = 12;
export function chronologicalPage<T>(rowsDescending: T[]): T[] {
  return rowsDescending.slice(0, CHAT_PAGE_SIZE).reverse();
}
export function boundedLiveHistory<T>(messages: T[]): T[] {
  return messages.slice(-CHAT_PAGE_SIZE);
}