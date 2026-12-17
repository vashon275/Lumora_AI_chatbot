import { useEffect, useRef, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { AlertCircle, Mic, MicOff, SendHorizontal, X } from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  disabled: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  disabled,
  inputRef,
}: ChatInputProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = inputRef ?? internalRef;

  const {
    isSupported,
    isListening,
    speechError,
    toggleListening,
    stopListening,
    clearSpeechError,
  } = useSpeechRecognition({
    currentInput: value,
    onTranscriptChange: onChange,
  });

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
  }, [value, textareaRef]);

  const submitMessage = () => {
    if (disabled || !value.trim()) return;
    if (isListening) {
      stopListening();
    }
    onSubmit();
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitMessage();
    }
  };

  return (
    <div className="px-3 sm:px-6 pb-3 sm:pb-5 pt-2">
      <div className="mx-auto max-w-4xl space-y-2">
        {isListening && (
          <div
            role="status"
            aria-live="polite"
            className="animate-message-rise flex items-center justify-between gap-3 rounded-xl border border-blue-600/25 bg-white/85 px-3.5 py-2 text-xs text-slate-800 backdrop-blur-md shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
                <span className="voice-bar-1 h-3 w-0.5 origin-bottom rounded-full bg-blue-700" />
                <span className="voice-bar-2 h-3.5 w-0.5 origin-bottom rounded-full bg-slate-900" />
                <span className="voice-bar-3 h-2.5 w-0.5 origin-bottom rounded-full bg-sky-600" />
                <span className="voice-bar-4 h-3 w-0.5 origin-bottom rounded-full bg-blue-700" />
              </div>
              <span>Listening via Web Speech API — speak your message clearly</span>
            </div>
            <button
              type="button"
              onClick={stopListening}
              className="rounded-md border border-slate-900/15 bg-slate-900/5 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-900/10 whitespace-nowrap shrink-0"
            >
              Stop
            </button>
          </div>
        )}

        {speechError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-amber-600/25 bg-amber-50/90 px-3.5 py-2 text-xs text-amber-950 backdrop-blur-md shadow-sm"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{speechError}</span>
            </div>
            <button
              type="button"
              onClick={clearSpeechError}
              aria-label="Dismiss voice dictation notice"
              className="rounded p-1 text-amber-800 hover:bg-amber-900/10 shrink-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <form
          onSubmit={handleFormSubmit}
          className="lumora-glass-bar flex items-end gap-2 rounded-2xl p-2 focus-within:border-slate-900/30 focus-within:ring-2 focus-within:ring-blue-600/15 transition-all"
        >
          <label htmlFor="chat-message-input" className="sr-only">
            Type or dictate your message for Lumora AI
          </label>
          <textarea
            ref={textareaRef}
            id="chat-message-input"
            rows={1}
            maxLength={500}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={
              isListening
                ? 'Listening... speak now'
                : 'Ask Lumora AI or dictate...'
            }
            className="max-h-36 min-h-[42px] flex-1 resize-none bg-transparent px-3 py-2 text-[15px] leading-snug text-slate-900 placeholder:text-slate-500 focus:outline-none disabled:opacity-60"
          />

          <button
            type="button"
            onClick={toggleListening}
            disabled={disabled}
            aria-label={isListening ? 'Stop voice dictation' : 'Start voice dictation'}
            aria-pressed={isListening}
            title={
              !isSupported
                ? 'Voice dictation (requires Chrome or Edge Web Speech API)'
                : isListening
                ? 'Stop voice dictation'
                : 'Dictate message with microphone'
            }
            className={`inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border transition-all shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-40 disabled:cursor-not-allowed ${
              isListening
                ? 'border-blue-700 bg-blue-600/15 text-blue-800 hover:bg-blue-600/25'
                : 'border-slate-900/12 bg-white/60 text-slate-700 hover:border-slate-900/30 hover:bg-white hover:text-slate-950'
            }`}
          >
            {isListening ? (
              <MicOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          <button
            type="submit"
            disabled={disabled || !value.trim()}
            aria-label="Send message"
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-medium text-white shadow-sm transition-all whitespace-nowrap shrink-0 hover:bg-blue-900 disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <span>Send</span>
            <SendHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
