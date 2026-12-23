const rateLimitBuckets = new Map<string, number[]>();
const MAX_BUCKETS = 5000;

function pruneStaleBuckets(now: number, maxWindowMs: number) {
  if (rateLimitBuckets.size <= MAX_BUCKETS) return;
  const cutoff = now - maxWindowMs;
  for (const [key, timestamps] of Array.from(rateLimitBuckets.entries())) {
    const filtered = timestamps.filter((ts) => ts > cutoff);
    if (filtered.length === 0) {
      rateLimitBuckets.delete(key);
    } else {
      rateLimitBuckets.set(key, filtered);
    }
    if (rateLimitBuckets.size <= Math.floor(MAX_BUCKETS * 0.8)) break;
  }
}

export function checkRateLimit(
  bucket: string,
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const mapKey = `${bucket}:${key || 'anon'}`;

  pruneStaleBuckets(now, windowMs);

  const existing = rateLimitBuckets.get(mapKey) ?? [];
  const active = existing.filter((ts) => ts > cutoff);

  if (active.length >= maxRequests) {
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitBuckets.set(mapKey, active);
    return { allowed: false, retryAfterSec };
  }

  active.push(now);
  rateLimitBuckets.set(mapKey, active);
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'unknown';
}
