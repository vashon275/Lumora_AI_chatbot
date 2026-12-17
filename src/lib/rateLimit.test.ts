import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateLimiter } from './rateLimit';

test('rateLimiter allows up to 20 requests per minute per IP and blocks the 21st', () => {
  const limiter = createRateLimiter({ maxRequests: 20, windowMs: 60_000 });
  const baseTime = 1_700_000_000_000;

  for (let i = 0; i < 20; i += 1) {
    const res = limiter.check('127.0.0.1', baseTime + i * 100);
    assert.equal(res.allowed, true);
    assert.equal(res.remaining, 19 - i);
  }

  const blocked = limiter.check('127.0.0.1', baseTime + 5_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds > 0);

  // Different IP is tracked independently
  const otherIp = limiter.check('10.0.0.2', baseTime + 5_000);
  assert.equal(otherIp.allowed, true);
  assert.equal(otherIp.remaining, 19);

  // After the 60-second window expires, requests are allowed again
  const afterWindow = limiter.check('127.0.0.1', baseTime + 61_000);
  assert.equal(afterWindow.allowed, true);
});
