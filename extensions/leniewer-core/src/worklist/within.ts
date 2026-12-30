export class NoAnswer extends Error {}

/** Gives up on an answer that does not come, so that one question can't hold back everything else. */
export function within<T>(ms: number, asked: Promise<T>): Promise<T> {
  let timer = 0;
  const late = new Promise<never>((_, reject) => (timer = window.setTimeout(() => reject(new NoAnswer(`no answer within ${ms / 1000} seconds`)), ms)));
  return Promise.race([asked, late]).finally(() => window.clearTimeout(timer));
}
