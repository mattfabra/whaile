/** Share concurrent reads only. Never reuse a completed quote for signing. */
export const JUPITER_BUSY_MESSAGE = 'A Jupiter está recebendo muitas consultas. Aguarde alguns instantes e tente novamente.';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export function createQuoteRequestGate(now: () => number = Date.now, spacingMs = 1000) {
  const inflight = new Map<string, Promise<unknown>>();
  let blockedUntil = 0;
  let nextStart = 0;
  let lastThrottleAt: number | null = null;
  return {
    pauseReadAfterThrottle(retryAfterSeconds?: number) {
      const first = lastThrottleAt === null || now() - lastThrottleAt > 60_000;
      lastThrottleAt = now();
      const seconds = first ? 5 : Math.max(5, Math.min(30, retryAfterSeconds || 10));
      blockedUntil = Math.max(blockedUntil, now() + seconds * 1000);
    },
    pause(seconds: number) {
      blockedUntil = Math.max(blockedUntil, now() + Math.max(1, seconds) * 1000);
    },
    /**
     * Signing-time quotes skip the background queue and rate-limit cooldown,
     * retry briefly on throttling, and push background reads back so the
     * upstream budget goes to the operation the user is confirming.
     */
    async runPriority<T>(request: () => Promise<T>, retries = 3): Promise<T> {
      let lastError: unknown;
      for (let attempt = 0; attempt <= retries; attempt++) {
        nextStart = Math.max(nextStart, now() + 4000);
        try {
          return await request();
        } catch (err) {
          lastError = err;
          if (!(err instanceof Error) || err.message !== JUPITER_BUSY_MESSAGE || attempt === retries) throw err;
          await sleep(800 * (attempt + 1));
        }
      }
      throw lastError;
    },
    async run<T>(key: string, request: () => Promise<T>): Promise<T> {
      if (now() < blockedUntil) throw new Error(JUPITER_BUSY_MESSAGE);
      const pending = inflight.get(key);
      if (pending) return pending as Promise<T>;
      const startAt = Math.max(now(), nextStart);
      nextStart = startAt + spacingMs;
      const promise = (async () => {
        const delay = startAt - now();
        if (delay > 0) await sleep(delay);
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
