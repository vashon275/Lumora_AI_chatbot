import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAuthMiddleware,
  extractBearerToken,
  isAdminUid,
} from './auth.js';

test('extractBearerToken parses valid Bearer headers and rejects malformed ones', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('bearer my-token'), 'my-token');
  assert.equal(extractBearerToken(undefined), null);
  assert.equal(extractBearerToken(''), null);
  assert.equal(extractBearerToken('Basic xyz'), null);
  assert.equal(extractBearerToken('Bearer '), null);
  assert.equal(extractBearerToken('Bearer tok extra'), null);
});

test('createAuthMiddleware returns 401 when token is missing or invalid, and uid when valid', async () => {
  const middleware = createAuthMiddleware(async (token) => {
    if (token === 'valid-firebase-jwt') {
      return { uid: 'uid_user_123' };
    }
    throw new Error('Invalid token signature');
  });

  const missing = await middleware(undefined);
  assert.equal(missing.ok, false);
  if (!missing.ok) {
    assert.equal(missing.status, 401);
  }

  const invalid = await middleware('Bearer bad-token');
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.equal(invalid.status, 401);
    assert.doesNotMatch(invalid.error, /Invalid token signature/);
  }

  const valid = await middleware('Bearer valid-firebase-jwt');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.uid, 'uid_user_123');
  }
});

test('isAdminUid checks comma-separated ADMIN_UIDS list accurately', () => {
  const raw = 'admin_one, admin_two ,admin_three';
  assert.equal(isAdminUid('admin_one', raw), true);
  assert.equal(isAdminUid('admin_two', raw), true);
  assert.equal(isAdminUid('guest_999', raw), false);
  assert.equal(isAdminUid('', raw), false);
  assert.equal(isAdminUid('admin_one', undefined), false);
});
