export interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionInstanceLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

/**
 * Safely retrieves the browser's Web Speech API SpeechRecognition constructor.
 */
export function getSpeechRecognitionConstructor(
  win: unknown = typeof window !== 'undefined' ? window : undefined
): SpeechRecognitionConstructor | null {
  if (!win || typeof win !== 'object') return null;
  const record = win as Record<string, unknown>;
  const ctor = record.SpeechRecognition ?? record.webkitSpeechRecognition;
  return typeof ctor === 'function' ? (ctor as SpeechRecognitionConstructor) : null;
}

/**
 * Merges pre-existing input text with final and interim speech transcripts
 * while preserving clean single-space separation.
 */
export function mergeSpeechTranscript(
  baseText: string,
  finalTranscript: string,
  interimTranscript: string
): string {
  const spoken = [finalTranscript.trim(), interimTranscript.trim()]
    .filter(Boolean)
    .join(' ')
    .trim();

  if (!spoken) {
    return baseText;
  }

  const trimmedBase = baseText.trimEnd();
  if (!trimmedBase) {
    return spoken;
  }

  return `${trimmedBase} ${spoken}`;
}

/**
 * Extracts accumulated final and interim transcript strings from a Web Speech
 * API result list.
 */
export function extractSpeechTranscripts(results: SpeechRecognitionEventLike['results']): {
  finalTranscript: string;
  interimTranscript: string;
} {
  let finalTranscript = '';
  let interimTranscript = '';

  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const transcript = result?.[0]?.transcript ?? '';
    if (!transcript) continue;
    if (result.isFinal) {
      finalTranscript += `${transcript} `;
    } else {
      interimTranscript += `${transcript} `;
    }
  }

  return {
    finalTranscript: finalTranscript.trim(),
    interimTranscript: interimTranscript.trim(),
  };
}

/**
 * Maps Web Speech API error codes to beginner-friendly UI messages.
 */
export function formatSpeechError(errorCode: string): string | null {
  switch (errorCode) {
    case 'aborted':
      return null;
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was denied. Please enable microphone permissions in your browser settings.';
    case 'no-speech':
      return 'No speech was detected. Please speak clearly and try again.';
    case 'audio-capture':
      return 'No microphone was detected on this device.';
    case 'network':
      return 'Speech recognition could not connect to the browser speech service. Please try again or type your message.';
    default:
      return 'Voice dictation encountered an unexpected error. Please try again.';
  }
}
