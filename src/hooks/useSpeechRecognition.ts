import { useCallback, useEffect, useRef, useState } from 'react';
import {
  extractSpeechTranscripts,
  formatSpeechError,
  getSpeechRecognitionConstructor,
  mergeSpeechTranscript,
  type SpeechRecognitionInstanceLike,
} from '../lib/speech';

interface UseSpeechRecognitionOptions {
  currentInput: string;
  onTranscriptChange: (nextValue: string) => void;
}

export function useSpeechRecognition({
  currentInput,
  onTranscriptChange,
}: UseSpeechRecognitionOptions) {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const baseInputRef = useRef('');
  const currentInputRef = useRef(currentInput);
  const onTranscriptChangeRef = useRef(onTranscriptChange);

  useEffect(() => {
    currentInputRef.current = currentInput;
  }, [currentInput]);

  useEffect(() => {
    onTranscriptChangeRef.current = onTranscriptChange;
  }, [onTranscriptChange]);

  useEffect(() => {
    setIsSupported(Boolean(getSpeechRecognitionConstructor()));
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup error
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error if already stopped
      }
    }
    setIsListening(false);
    setInterimText('');
  }, []);

  const startListening = useCallback(() => {
    const SpeechCtor = getSpeechRecognitionConstructor();
    if (!SpeechCtor) {
      setSpeechError(
        'Voice dictation is not supported in this browser. Try Google Chrome or Microsoft Edge, or type your message below.'
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore previous instance abort
      }
      recognitionRef.current = null;
    }

    setSpeechError(null);
    setInterimText('');
    baseInputRef.current = currentInputRef.current;

    const recognition = new SpeechCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang =
      typeof navigator !== 'undefined' && navigator.language
        ? navigator.language
        : 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const { finalTranscript, interimTranscript } = extractSpeechTranscripts(
        event.results
      );
      setInterimText(interimTranscript);
      const merged = mergeSpeechTranscript(
        baseInputRef.current,
        finalTranscript,
        interimTranscript
      );
      onTranscriptChangeRef.current(merged);
    };

    recognition.onerror = (event) => {
      const friendly = formatSpeechError(event.error);
      if (friendly) {
        setSpeechError(friendly);
      }
      setIsListening(false);
      setInterimText('');
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText('');
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setSpeechError('Could not start voice dictation. Please try again.');
      setIsListening(false);
      recognitionRef.current = null;
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const clearSpeechError = useCallback(() => {
    setSpeechError(null);
  }, []);

  return {
    isSupported,
    isListening,
    interimText,
    speechError,
    toggleListening,
    stopListening,
    clearSpeechError,
  };
}
