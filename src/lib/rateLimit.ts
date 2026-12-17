export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check: (ip: string, now?: number) => RateLimitResult;
  reset: () => void;
}

/**
 * Pure in-memory sliding-window rate limiter keyed by client IP address.
 * Default: 20 requests per 60,000 ms (1 minute).
 */
export function createRateLimiter(options?: {
  maxRequests?: number;
  windowMs?: number;
}): RateLimiter {
  const maxRequests = options?.maxRequests ?? 20;
  const windowMs = options?.windowMs ?? 60_000;
  const hitsByIp = new Map<string, number[]>();

  const check = (ip: string, now: number = Date.now()): RateLimitResult => {
    const key = ip || 'unknown';
    const cutoff = now - windowMs;
    const existing = hitsByIp.get(key) ?? [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      hitsByIp.set(key, recent);
      const oldestRecent = recent[0] ?? now;
      const retryAfterMs = Math.max(1000, oldestRecent + windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    recent.push(now);
    hitsByIp.set(key, recent);

    // Occasional cleanup if many distinct IPs accumulate
    if (hitsByIp.size > 1000) {
      for (const [entryIp, timestamps] of hitsByIp.entries()) {
        if (timestamps.every((ts) => ts <= cutoff)) {
          hitsByIp.delete(entryIp);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  };

  const reset = () => {
    hitsByIp.clear();
  };

  return { check, reset };
}
