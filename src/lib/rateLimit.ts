export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface DualRateLimitResult extends RateLimitResult {
  limitedBy?: 'user' | 'ip';
}

export interface RateLimiter {
  check: (key: string, now?: number) => RateLimitResult;
  peek: (key: string, now?: number) => RateLimitResult;
  reset: () => void;
}

/**
 * Pure in-memory sliding-window rate limiter keyed by an identifier (IP or UID).
 * Default: 20 requests per 60,000 ms (1 minute).
 */
export function createRateLimiter(options?: {
  maxRequests?: number;
  windowMs?: number;
}): RateLimiter {
  const maxRequests = options?.maxRequests ?? 20;
  const windowMs = options?.windowMs ?? 60_000;
  const hitsByKey = new Map<string, number[]>();

  const evaluate = (
    keyInput: string,
    now: number,
    recordHit: boolean
  ): RateLimitResult => {
    const key = keyInput || 'unknown';
    const cutoff = now - windowMs;
    const existing = hitsByKey.get(key) ?? [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      hitsByKey.set(key, recent);
      const oldestRecent = recent[0] ?? now;
      const retryAfterMs = Math.max(1000, oldestRecent + windowMs - now);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    if (recordHit) {
      recent.push(now);
      hitsByKey.set(key, recent);

      if (hitsByKey.size > 1000) {
        for (const [entryKey, timestamps] of hitsByKey.entries()) {
          if (timestamps.every((ts) => ts <= cutoff)) {
            hitsByKey.delete(entryKey);
          }
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  };

  return {
    check: (key: string, now: number = Date.now()) => evaluate(key, now, true),
    peek: (key: string, now: number = Date.now()) => evaluate(key, now, false),
    reset: () => {
      hitsByKey.clear();
    },
  };
}

/**
 * Enforces independent 20 req/min sliding-window limits per user UID and per IP.
 */
export function createDualRateLimiter(options?: {
  maxRequests?: number;
  windowMs?: number;
}) {
  const userLimiter = createRateLimiter(options);
  const ipLimiter = createRateLimiter(options);

  const checkDual = (
    uid: string,
    ip: string,
    now: number = Date.now()
  ): DualRateLimitResult => {
    const userStatus = userLimiter.peek(uid, now);
    if (!userStatus.allowed) {
      return { ...userStatus, limitedBy: 'user' };
    }

    const ipStatus = ipLimiter.peek(ip, now);
    if (!ipStatus.allowed) {
      return { ...ipStatus, limitedBy: 'ip' };
    }

    const recordedUser = userLimiter.check(uid, now);
    const recordedIp = ipLimiter.check(ip, now);

    return {
      allowed: true,
      remaining: Math.min(recordedUser.remaining, recordedIp.remaining),
      retryAfterSeconds: 0,
    };
  };

  const reset = () => {
    userLimiter.reset();
    ipLimiter.reset();
  };

  return { checkDual, reset };
}
