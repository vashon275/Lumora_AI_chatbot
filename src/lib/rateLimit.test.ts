import test from 'node:test';
import assert from 'node:assert/strict';
import { createDualRateLimiter, createRateLimiter } from './rateLimit.js';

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

test('dualRateLimiter enforces 20/min per user UID and per IP independently', () => {
  const dual = createDualRateLimiter({ maxRequests: 20, windowMs: 60_000 });
  const baseTime = 1_700_000_000_000;

  // Same user UID across 20 different IPs hits per-user limit on the 21st
  for (let i = 0; i < 20; i += 1) {
    const res = dual.checkDual('uid_alice', `10.0.0.${i + 1}`, baseTime + i * 50);
    assert.equal(res.allowed, true);
  }

  const blockedByUser = dual.checkDual('uid_alice', '10.0.0.99', baseTime + 2_000);
  assert.equal(blockedByUser.allowed, false);
  assert.equal(blockedByUser.limitedBy, 'user');
  assert.ok(blockedByUser.retryAfterSeconds > 0);

  // Different user on a shared IP is blocked once the IP reaches 20 total hits
  dual.reset();
  for (let i = 0; i < 20; i += 1) {
    const res = dual.checkDual(`uid_user_${i}`, '192.168.1.10', baseTime + i * 50);
    assert.equal(res.allowed, true);
  }

  const blockedByIp = dual.checkDual('uid_fresh_user', '192.168.1.10', baseTime + 2_000);
  assert.equal(blockedByIp.allowed, false);
  assert.equal(blockedByIp.limitedBy, 'ip');
  assert.ok(blockedByIp.retryAfterSeconds > 0);
});
