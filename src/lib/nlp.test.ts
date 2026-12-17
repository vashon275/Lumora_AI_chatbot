import test from 'node:test';
import assert from 'node:assert/strict';
import {
  preprocessText,
  matchPredefinedResponse,
  getFallbackResponse,
  levenshteinDistance,
  matchFuzzyKeyword,
  getDidYouMeanSuggestions,
} from './nlp';

test('preprocessText converts to lowercase, strips punctuation, and removes stop words', () => {
  const result = preprocessText('  What IS Artificial Intelligence?!  ');
  assert.equal(result.normalized, 'what is artificial intelligence');
  assert.deepEqual(result.tokens, ['what', 'is', 'artificial', 'intelligence']);
  assert.deepEqual(result.filteredTokens, ['artificial', 'intelligence']);
});

test('matchPredefinedResponse recognizes greetings with varied casing and punctuation', () => {
  const hello = matchPredefinedResponse('HELLO!!');
  assert.ok(hello);
  assert.equal(hello.category, 'Greetings');

  const hi = matchPredefinedResponse('  hi there! ');
  assert.ok(hi);
  assert.equal(hi.category, 'Greetings');

  const morning = matchPredefinedResponse('Good Morning, Lumora!');
  assert.ok(morning);
  assert.equal(morning.category, 'Greetings');
  assert.match(morning.answer, /Good morning/i);
});

test('matchPredefinedResponse answers AI, Programming, Technology, and General Knowledge questions', () => {
  const ai = matchPredefinedResponse('Tell me about machine learning?');
  assert.ok(ai);
  assert.equal(ai.category, 'Artificial Intelligence');
  assert.match(ai.answer, /Machine Learning/i);

  const prog = matchPredefinedResponse('Why is PYTHON so popular?');
  assert.ok(prog);
  assert.equal(prog.category, 'Programming');
  assert.match(prog.answer, /Python/i);

  const tech = matchPredefinedResponse('How does cloud computing work?');
  assert.ok(tech);
  assert.equal(tech.category, 'Technology');
  assert.match(tech.answer, /Cloud Computing/i);

  const gk = matchPredefinedResponse('How many planets are in the solar system?');
  assert.ok(gk);
  assert.equal(gk.category, 'General Knowledge');
  assert.match(gk.answer, /8 official planets/i);
});

test('matchPredefinedResponse returns null for out-of-scope open-ended queries', () => {
  const unknown = matchPredefinedResponse('Write a short poem about a silver lighthouse in winter.');
  assert.equal(unknown, null);

  const recipe = matchPredefinedResponse('How do I bake sourdough bread at home?');
  assert.equal(recipe, null);
});

test('getFallbackResponse returns helpful guidance mentioning core topics', () => {
  const fallback = getFallbackResponse('Explain dark matter in astrophysics');
  assert.match(fallback, /Artificial Intelligence/i);
  assert.match(fallback, /Programming/i);
});

test('levenshteinDistance and matchFuzzyKeyword enforce 4+ letter rule with distance <= 2', () => {
  assert.equal(levenshteinDistance('machin', 'machine'), 1);
  assert.equal(levenshteinDistance('lerning', 'learning'), 1);

  const fuzzyLong = matchFuzzyKeyword('machin', 'machine');
  assert.equal(fuzzyLong.matched, true);
  assert.equal(fuzzyLong.exact, false);
  assert.equal(fuzzyLong.distance, 1);

  // Short words (< 4 letters) must match exactly
  const shortWordNoMatch = matchFuzzyKeyword('cat', 'git');
  assert.equal(shortWordNoMatch.matched, false);
});

test('matchPredefinedResponse tolerates misspellings like "machin lerning" while exact scores higher', () => {
  const fuzzy = matchPredefinedResponse('machin lerning');
  assert.ok(fuzzy);
  assert.equal(fuzzy.entry.id, 'ai-machine-learning');
  assert.match(fuzzy.answer, /Machine Learning/i);

  const exact = matchPredefinedResponse('machine learning');
  assert.ok(exact);
  assert.ok(
    exact.analysis.confidence > fuzzy.analysis.confidence,
    'Exact match must score higher than fuzzy match'
  );
});

test('getDidYouMeanSuggestions returns top 3 closest sample questions for low-confidence queries', () => {
  const suggestions = getDidYouMeanSuggestions('quantum computer neural', 3);
  assert.equal(suggestions.length, 3);
  assert.ok(
    suggestions.some((s) => /Quantum Computing|Neural Networks|Deep Learning/i.test(s)),
    'Suggestions should include relevant sample questions'
  );
});
