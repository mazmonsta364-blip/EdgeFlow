const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export async function rateLimiter(
  userId: string,
  key: string,
  limit: number,
  windowSec: number,
): Promise<number | null> {
  const bucketKey = `${key}:${userId}`;
  const now = Date.now();
  const current = memoryBuckets.get(bucketKey);

  if (!current || current.resetAt <= now) {
    memoryBuckets.set(bucketKey, { count: 1, resetAt: now + windowSec * 1000 });
    return null;
  }

  current.count += 1;
  if (current.count > limit) {
    return Math.max(1, Math.ceil((current.resetAt - now) / 1000));
  }

  return null;
}
