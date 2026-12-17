import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractSpeechTranscripts,
  formatSpeechError,
  getSpeechRecognitionConstructor,
  mergeSpeechTranscript,
} from './speech';

test('mergeSpeechTranscript appends spoken text cleanly to empty or existing input', () => {
  assert.equal(mergeSpeechTranscript('', 'hello lumora', ''), 'hello lumora');
  assert.equal(
    mergeSpeechTranscript('What is', 'artificial', 'intelligence'),
    'What is artificial intelligence'
  );
  assert.equal(mergeSpeechTranscript('Existing text', '', ''), 'Existing text');
});

test('extractSpeechTranscripts separates final and interim results', () => {
  const results = {
    length: 2,
    0: { isFinal: true, length: 1, 0: { transcript: 'Explain machine' } },
    1: { isFinal: false, length: 1, 0: { transcript: 'learning' } },
  };
  const extracted = extractSpeechTranscripts(results);
  assert.equal(extracted.finalTranscript, 'Explain machine');
  assert.equal(extracted.interimTranscript, 'learning');
});

test('formatSpeechError translates error codes and suppresses intentional abort', () => {
  assert.equal(formatSpeechError('aborted'), null);
  assert.match(formatSpeechError('not-allowed') ?? '', /Microphone access was denied/i);
  assert.match(formatSpeechError('no-speech') ?? '', /No speech was detected/i);
  assert.match(formatSpeechError('audio-capture') ?? '', /No microphone/i);
});

test('getSpeechRecognitionConstructor detects standard or webkit prefix safely', () => {
  class MockSpeech {}
  assert.equal(getSpeechRecognitionConstructor({ SpeechRecognition: MockSpeech }), MockSpeech);
  assert.equal(
    getSpeechRecognitionConstructor({ webkitSpeechRecognition: MockSpeech }),
    MockSpeech
  );
  assert.equal(getSpeechRecognitionConstructor({}), null);
});
