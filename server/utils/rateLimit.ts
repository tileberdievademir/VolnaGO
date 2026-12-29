import { HttpError } from './http';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function enforceRateLimit(
  key: string,
  options: { limit: number; windowMs: number; message?: string },
): void {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return;
  }

  if (current.count >= options.limit) {
    throw new HttpError(
      429,
      options.message || 'Слишком много запросов. Подождите немного и попробуйте снова.',
      'RATE_LIMITED',
    );
  }
  current.count += 1;
}

export function clearRateLimits(): void {
  buckets.clear();
}

export function getClientIp(headers: Record<string, string | string[] | undefined>, remoteAddress?: string): string {
  const forwarded = headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(',')[0].trim();
  }
  return remoteAddress || 'unknown';
}
