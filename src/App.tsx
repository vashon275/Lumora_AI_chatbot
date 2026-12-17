import { useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { ChatInput } from './components/ChatInput';
import { ChatMessageBubble } from './components/ChatMessageBubble';
import { Header } from './components/Header';
import { StatsView } from './components/StatsView';
import { TypingIndicator } from './components/TypingIndicator';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  logChatInteraction,
  recordUnansweredQuestion,
  submitFeedback,
} from './lib/db';
import {
  buildUnmatchedAnalysis,
  getDidYouMeanSuggestions,
  getFallbackResponse,
  matchPredefinedResponse,
} from './lib/nlp';
import type { ChatApiResponse, ChatMessage, FeedbackVote } from './types/chat';

const SESSION_STORAGE_KEY = 'lumora_ai_chat_history_v1';

type AppView = 'chat' | 'stats';

function getInitialView(): AppView {
  if (typeof window !== 'undefined' && window.location.pathname === '/stats') {
    return 'stats';
  }
  return 'chat';
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function loadSessionHistory(): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() => getInitialView());
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadSessionHistory());
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(getInitialView());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // Ignore storage quota issues
    }
  }, [messages]);

  useEffect(() => {
    if (activeView === 'chat') {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isTyping, activeView]);

  const navigateTo = (view: AppView) => {
    const targetPath = view === 'stats' ? '/stats' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setActiveView(view);
  };

  const handleClearChat = () => {
    setMessages([]);
    setErrorMessage(null);
    setInputValue('');
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage issues
    }
  };

  const handleGoHome = () => {
    if (activeView === 'stats') {
      navigateTo('chat');
      return;
    }
    handleClearChat();
  };

  const handleFocusInput = () => {
    if (activeView !== 'chat') {
      navigateTo('chat');
    }
    setTimeout(() => chatInputRef.current?.focus(), 0);
  };

  const handleVote = (messageId: string, vote: FeedbackVote) => {
    const target = messages.find((m) => m.id === messageId);
    if (!target || target.role !== 'assistant' || target.vote) {
      return;
    }

    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, vote } : m))
    );

    void submitFeedback({
      messageId,
      question: target.userQuestion || 'Session question',
      answer: target.content,
      vote,
    });
  };

  const handleSendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? inputValue).trim();
    if (!text || isTyping) return;

    if (activeView !== 'chat') {
      navigateTo('chat');
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      content: text,
      timestamp: formatCurrentTime(),
    };

    const historySnapshot = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMessage]);
    if (!overrideText) {
      setInputValue('');
    }
    setErrorMessage(null);
    setIsTyping(true);

    const fetchController = new AbortController();
    const fetchTimeout = setTimeout(() => fetchController.abort(), 12000);

    try {
      const [response] = await Promise.all([
        fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: fetchController.signal,
          body: JSON.stringify({
            message: text,
            history: historySnapshot,
          }),
        }),
        new Promise((resolve) => setTimeout(resolve, 240)),
      ]);
      clearTimeout(fetchTimeout);

      if (response.status === 429) {
        const rateError = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setErrorMessage(
          rateError?.error ||
            'You have reached the rate limit (20 requests per minute). Please wait a moment and try again.'
        );
        return;
      }

      if (!response.ok) {
        throw new Error(`Server responded with status ${response.status}`);
      }

      const data = (await response.json()) as ChatApiResponse;

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'assistant',
        content: data.reply,
        timestamp: formatCurrentTime(),
        source: data.source,
        category: data.category,
        nlpAnalysis: data.nlpAnalysis,
        apiNotice: data.apiNotice,
        suggestions: data.suggestions,
        userQuestion: text,
      };

      setMessages((prev) => [...prev, assistantMessage]);

      void logChatInteraction({
        question: text,
        answer: data.reply,
        source: data.source,
      });

      if (data.source === 'gemini' || data.source === 'fallback') {
        void recordUnansweredQuestion(text);
      }
    } catch {
      const localMatch = matchPredefinedResponse(text);
      const suggestions = localMatch
        ? undefined
        : getDidYouMeanSuggestions(text, 3);

      const assistantMessage: ChatMessage = localMatch
        ? {
            id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role: 'assistant',
            content: localMatch.answer,
            timestamp: formatCurrentTime(),
            source: 'predefined',
            category: localMatch.category,
            nlpAnalysis: localMatch.analysis,
            userQuestion: text,
          }
        : {
            id: `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role: 'assistant',
            content: getFallbackResponse(text),
            timestamp: formatCurrentTime(),
            source: 'fallback',
            nlpAnalysis: buildUnmatchedAnalysis(text),
            suggestions,
            userQuestion: text,
            apiNotice:
              'Backend server was unreachable; showing local fallback response.',
          };

      if (!localMatch) {
        setErrorMessage(
          'Unable to reach the chat server. Local NLP matching and fallback mode remain active.'
        );
      }

      setMessages((prev) => [...prev, assistantMessage]);

      void logChatInteraction({
        question: text,
        answer: assistantMessage.content,
        source: assistantMessage.source,
      });

      if (!localMatch) {
        void recordUnansweredQuestion(text);
      }
    } finally {
      clearTimeout(fetchTimeout);
      setIsTyping(false);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="lumora-studio-canvas relative flex h-dvh flex-col overflow-hidden text-slate-900">
      <AmbientBackdrop subtle={hasMessages || activeView === 'stats'} />

      <div className="relative z-10 flex h-full flex-col overflow-hidden">
        <Header
          activeView={activeView}
          hasMessages={hasMessages}
          onClearChat={handleClearChat}
          onQuickPrompt={(question) => handleSendMessage(question)}
          onStartChatting={handleFocusInput}
          onGoHome={handleGoHome}
          onOpenStats={() => navigateTo('stats')}
        />

        {errorMessage && (
          <div
            role="alert"
            className="mx-auto mt-2 w-full max-w-4xl px-4"
          >
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-600/25 bg-amber-50/90 px-3.5 py-2 text-xs text-amber-950 backdrop-blur-md">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                aria-label="Dismiss error message"
                className="rounded p-1 hover:bg-amber-900/10"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        <main className="lumora-scroll flex-1 overflow-y-auto">
          {activeView === 'stats' ? (
            <StatsView onBackToChat={() => navigateTo('chat')} />
          ) : !hasMessages ? (
            <WelcomeScreen onSelectQuestion={(question) => handleSendMessage(question)} />
          ) : (
            <div
              aria-label="Conversation history"
              className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 sm:py-8"
            >
              {messages.map((message) => (
                <ChatMessageBubble
                  key={message.id}
                  message={message}
                  onSelectSuggestion={(q) => handleSendMessage(q)}
                  onVote={handleVote}
                  disabledActions={isTyping}
                />
              ))}
              {isTyping && <TypingIndicator />}
              <div ref={threadEndRef} />
            </div>
          )}
        </main>

        {activeView === 'chat' && (
          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSubmit={() => handleSendMessage()}
            disabled={isTyping}
            inputRef={chatInputRef}
          />
        )}
      </div>
    </div>
  );
}

