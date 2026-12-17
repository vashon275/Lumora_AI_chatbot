import { useEffect, useState, type ReactNode } from 'react';
import {
  Check,
  Copy,
  Info,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from 'lucide-react';
import type { ChatMessage, FeedbackVote } from '../types/chat';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  onSelectSuggestion?: (question: string) => void;
  onVote?: (messageId: string, vote: FeedbackVote) => void;
  disabledActions?: boolean;
}

/**
 * Sanitizes markdown/assistant output before rendering into React text nodes:
 * strips unsafe control characters, bidi overrides, HTML tags, and scriptable URL schemes.
 * Never uses dangerouslySetInnerHTML.
 */
function sanitizeMarkdownText(content: string): string {
  return content
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/\b(?:javascript|vbscript|data):/gi, '[blocked]:');
}

function stripMarkdownForSpeech(content: string): string {
  return sanitizeMarkdownText(content)
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^[-*]\s+/gm, '')
    .replace(/\n+/g, '. ');
}

function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function renderInlineFormatting(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-slate-950">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={index}
          className="rounded bg-slate-900/6 px-1.5 py-0.5 font-mono text-[0.85em] text-blue-900 border border-slate-900/10"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

function FormattedMessageContent({ content }: { content: string }) {
  const safeContent = sanitizeMarkdownText(content);
  const blocks = safeContent.split(/\n\n+/);

  return (
    <div className="space-y-2.5 text-[15px] leading-relaxed text-slate-800">
      {blocks.map((block, idx) => {
        const lines = block.split('\n').filter((line) => line.trim().length > 0);
        const firstBulletIdx = lines.findIndex((line) => /^[-*]\s+/.test(line.trim()));
        const firstNumberIdx = lines.findIndex((line) => /^\d+\.\s+/.test(line.trim()));

        if (
          firstBulletIdx !== -1 &&
          lines.slice(firstBulletIdx).every((line) => /^[-*]\s+/.test(line.trim()))
        ) {
          const leadLines = lines.slice(0, firstBulletIdx);
          const listLines = lines.slice(firstBulletIdx);
          return (
            <div key={idx} className="space-y-1.5">
              {leadLines.length > 0 && (
                <p>{renderInlineFormatting(leadLines.join(' '))}</p>
              )}
              <ul className="list-disc space-y-1.5 pl-5 text-slate-700">
                {listLines.map((line, lineIdx) => (
                  <li key={lineIdx}>
                    {renderInlineFormatting(line.trim().replace(/^[-*]\s+/, ''))}
                  </li>
                ))}
              </ul>
            </div>
          );
        }

        if (
          firstNumberIdx !== -1 &&
          lines.slice(firstNumberIdx).every((line) => /^\d+\.\s+/.test(line.trim()))
        ) {
          const leadLines = lines.slice(0, firstNumberIdx);
          const listLines = lines.slice(firstNumberIdx);
          return (
            <div key={idx} className="space-y-1.5">
              {leadLines.length > 0 && (
                <p>{renderInlineFormatting(leadLines.join(' '))}</p>
              )}
              <ol className="list-decimal space-y-1.5 pl-5 text-slate-700">
                {listLines.map((line, lineIdx) => (
                  <li key={lineIdx}>
                    {renderInlineFormatting(line.trim().replace(/^\d+\.\s+/, ''))}
                  </li>
                ))}
              </ol>
            </div>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-wrap">
            {renderInlineFormatting(block)}
          </p>
        );
      })}
    </div>
  );
}

function formatSourceLabel(message: ChatMessage): string {
  if (message.source === 'predefined') {
    return message.category
      ? `Knowledge Base · ${message.category}`
      : 'Knowledge Base';
  }
  if (message.source === 'gemini') {
    return 'Gemini AI';
  }
  return 'Standard Fallback';
}

export function ChatMessageBubble({
  message,
  onSelectSuggestion,
  onVote,
  disabledActions = false,
}: ChatMessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const ttsSupported = isSpeechSynthesisSupported();
  const isUser = message.role === 'user';

  useEffect(() => {
    return () => {
      if (isSpeaking && ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSpeaking, ttsSupported]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleToggleSpeech = () => {
    if (!ttsSupported) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      stripMarkdownForSpeech(message.content)
    );
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  if (isUser) {
    return (
      <div className="animate-message-rise flex justify-end">
        <div className="max-w-[85%] sm:max-w-[75%]">
          <div className="rounded-2xl rounded-br-sm bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 px-4 py-3 text-[15px] leading-relaxed text-white shadow-lg shadow-slate-950/15">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
          <div className="mt-1.5 flex justify-end text-xs text-slate-500 tabular-nums">
            <span>You</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{message.timestamp}</span>
          </div>
        </div>
      </div>
    );
  }

  const hasVoted = Boolean(message.vote);

  return (
    <div className="animate-message-rise flex justify-start">
      <div className="max-w-[92%] sm:max-w-[82%]">
        <div className="lumora-glass-card rounded-2xl rounded-bl-sm px-5 py-4 text-slate-800">
          <FormattedMessageContent content={message.content} />

          {message.apiNotice && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-slate-900/10 bg-slate-900/4 px-3 py-2 text-xs text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
              <span>{message.apiNotice}</span>
            </div>
          )}

          {message.suggestions && message.suggestions.length > 0 && (
            <div className="mt-3.5 border-t border-slate-900/8 pt-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium tracking-[0.06em] text-slate-500 uppercase">
                <Sparkles className="h-3 w-3 text-blue-700" aria-hidden="true" />
                <span>Did you mean</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {message.suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={disabledActions}
                    onClick={() => onSelectSuggestion?.(suggestion)}
                    className="rounded-xl border border-slate-900/12 bg-white/75 px-3 py-1.5 text-left text-xs font-medium text-slate-700 shadow-xs transition-all hover:border-blue-600/35 hover:bg-white hover:text-blue-900 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
          <span className="font-medium text-slate-700">Lumora AI</span>
          <span aria-hidden="true">·</span>
          <span className="text-blue-700">{formatSourceLabel(message)}</span>
          <span aria-hidden="true">·</span>
          <span>{message.timestamp}</span>
          <span aria-hidden="true">·</span>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy response"
            className="inline-flex items-center gap-1 rounded px-1 py-0.5 text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-blue-700" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          {ttsSupported && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleToggleSpeech}
                aria-label={isSpeaking ? 'Stop speaking response' : 'Read response aloud'}
                aria-pressed={isSpeaking}
                className={`inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isSpeaking
                    ? 'font-medium text-blue-700 hover:text-blue-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {isSpeaking ? (
                  <>
                    <Square className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Listen</span>
                  </>
                )}
              </button>
            </>
          )}

          {onVote && (
            <>
              <span aria-hidden="true">·</span>
              <div
                className="inline-flex items-center gap-1"
                role="group"
                aria-label="Rate this response"
              >
                <button
                  type="button"
                  disabled={hasVoted}
                  onClick={() => onVote(message.id, 'up')}
                  aria-label="Mark response helpful"
                  aria-pressed={message.vote === 'up'}
                  className={`inline-flex items-center rounded p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    message.vote === 'up'
                      ? 'bg-blue-50 text-blue-700'
                      : hasVoted
                      ? 'text-slate-300 cursor-default'
                      : 'text-slate-500 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={hasVoted}
                  onClick={() => onVote(message.id, 'down')}
                  aria-label="Mark response not helpful"
                  aria-pressed={message.vote === 'down'}
                  className={`inline-flex items-center rounded p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    message.vote === 'down'
                      ? 'bg-rose-50 text-rose-700'
                      : hasVoted
                      ? 'text-slate-300 cursor-default'
                      : 'text-slate-500 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

