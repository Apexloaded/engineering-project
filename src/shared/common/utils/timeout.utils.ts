export const DEFAULT_TIMEOUT = 30000;

/**
 * Utility: Create timeout promise
 * @param ms
 * @returns
 */
export function createTimeoutPromise(ms: number): Promise<never> {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error('AI processing timeout')), ms),
  );
}

export async function withTimeout<T>(
  fn: () => Promise<T>,
  ms: number = DEFAULT_TIMEOUT,
): Promise<T> {
  return Promise.race([fn(), createTimeoutPromise(ms)]);
}
