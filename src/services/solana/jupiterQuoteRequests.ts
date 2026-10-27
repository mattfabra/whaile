/** Share concurrent reads only. Never reuse a completed quote for signing. */
export const JUPITER_BUSY_MESSAGE = 'A Jupiter está recebendo muitas consultas. Aguarde alguns instantes e tente novamente.';

export function createQuoteRequestGate(now: () => number = Date.now, spacingMs = 1000) {
  const inflight = new Map<string, Promise<unknown>>();
  let blockedUntil = 0;
  let nextStart = 0;
  return {
    pause(seconds: number) {
      blockedUntil = Math.max(blockedUntil, now() + Math.max(1, seconds) * 1000);
    },
    async run<T>(key: string, request: () => Promise<T>): Promise<T> {
      if (now() < blockedUntil) throw new Error(JUPITER_BUSY_MESSAGE);
      const pending = inflight.get(key);
      if (pending) return pending as Promise<T>;
      const startAt = Math.max(now(), nextStart);
      nextStart = startAt + spacingMs;
      const promise = (async () => {
        const delay = startAt - now();
        if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
        if (now() < blockedUntil) throw new Error(JUPITER_BUSY_MESSAGE);
        return request();
      })();
      inflight.set(key, promise);
      try {
        return await promise;
      } finally {
        if (inflight.get(key) === promise) inflight.delete(key);
      }
    },
  };
}

export const quoteRequestGate = createQuoteRequestGate();