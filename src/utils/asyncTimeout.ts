export class TimeoutError extends Error {
  constructor(label: string, ms: number) {
    super(`${label} timed out after ${ms}ms`);
    this.name = "TimeoutError";
  }
}

export const withTimeout = <T>(promise: Promise<T>, ms: number, label = "Operation") =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new TimeoutError(label, ms)), ms);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });

export const withTimeoutFallback = async <T>(
  promise: Promise<T>,
  ms: number,
  fallback: T,
  label = "Operation"
): Promise<T> => {
  try {
    return await withTimeout(promise, ms, label);
  } catch (error) {
    console.warn(`[timeout] ${label}`, error);
    return fallback;
  }
};