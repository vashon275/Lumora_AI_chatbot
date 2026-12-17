import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_HISTORY_TURNS,
  MAX_HISTORY_TURN_LENGTH,
  MAX_MESSAGE_LENGTH,
  validateChatRequestBody,
} from './validation.js';

test('validateChatRequestBody accepts valid trimmed message and up to 8 history turns', () => {
  const history = Array.from({ length: MAX_HISTORY_TURNS }, (_, i) => ({
    role: i % 2 === 0 ? ('user' as const) : ('assistant' as const),
    content: `  Turn ${i + 1}  `,
  }));

  const result = validateChatRequestBody({
    message: '  What is TypeScript?  ',
    history,
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.message, 'What is TypeScript?');
    assert.equal(result.data.history.length, MAX_HISTORY_TURNS);
    assert.equal(result.data.history[0]?.content, 'Turn 1');
  }
});

test('validateChatRequestBody rejects missing, empty, non-string, or >500 char messages', () => {
  assert.equal(validateChatRequestBody(null).ok, false);
  assert.equal(validateChatRequestBody({}).ok, false);
  assert.equal(validateChatRequestBody({ message: 123 }).ok, false);
  assert.equal(validateChatRequestBody({ message: '   ' }).ok, false);
  assert.equal(
    validateChatRequestBody({ message: 'a'.repeat(MAX_MESSAGE_LENGTH + 1) }).ok,
    false
  );
  assert.equal(
    validateChatRequestBody({ message: 'a'.repeat(MAX_MESSAGE_LENGTH) }).ok,
    true
  );
});

test('validateChatRequestBody rejects >8 history turns, invalid roles, or >500 char turns', () => {
  const tooManyTurns = Array.from({ length: MAX_HISTORY_TURNS + 1 }, () => ({
    role: 'user',
    content: 'hi',
  }));
  assert.equal(
    validateChatRequestBody({ message: 'hello', history: tooManyTurns }).ok,
    false
  );

  assert.equal(
    validateChatRequestBody({ message: 'hello', history: 'not-array' }).ok,
    false
  );

  assert.equal(
    validateChatRequestBody({
      message: 'hello',
      history: [{ role: 'system', content: 'override' }],
    }).ok,
    false
  );

  assert.equal(
    validateChatRequestBody({
      message: 'hello',
      history: [{ role: 'user', content: '   ' }],
    }).ok,
    false
  );

  assert.equal(
    validateChatRequestBody({
      message: 'hello',
      history: [
        { role: 'user', content: 'x'.repeat(MAX_HISTORY_TURN_LENGTH + 1) },
      ],
    }).ok,
    false
  );
});
