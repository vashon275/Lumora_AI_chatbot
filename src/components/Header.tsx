import { BarChart3, Trash2 } from 'lucide-react';
import { LumoraLogo } from './LumoraLogo';

interface HeaderProps {
  activeView: 'chat' | 'stats';
  hasMessages: boolean;
  onClearChat: () => void;
  onQuickPrompt: (question: string) => void;
  onStartChatting: () => void;
  onGoHome: () => void;
  onOpenStats: () => void;
}

export function Header({
  activeView,
  hasMessages,
  onClearChat,
  onQuickPrompt,
  onStartChatting,
  onGoHome,
  onOpenStats,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 px-3 sm:px-6 pt-3 sm:pt-4">
      <div className="lumora-glass-bar mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-8 rounded-2xl sm:rounded-full px-3.5 sm:px-6 py-2 sm:py-2.5">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 rounded-lg min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <LumoraLogo className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
          <span className="font-display text-sm sm:text-[15px] font-medium tracking-[0.22em] text-slate-900 uppercase">
            Lumora
          </span>
        </button>

        {/* Zone 2: Clean single-line domain links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-[13px] font-normal text-slate-600"
        >
          <button
            type="button"
            onClick={onGoHome}
            className={`whitespace-nowrap shrink-0 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded ${
              activeView === 'chat'
                ? 'font-medium text-slate-950'
                : 'hover:text-slate-950'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => onQuickPrompt('What is Artificial Intelligence?')}
            className="whitespace-nowrap shrink-0 py-1.5 hover:text-slate-950 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          >
            Intelligence
          </button>
          <button
            type="button"
            onClick={() => onQuickPrompt('What is Python and why is it popular for AI?')}
            className="whitespace-nowrap shrink-0 py-1.5 hover:text-slate-950 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          >
            Programming
          </button>
          <button
            type="button"
            onClick={() => onQuickPrompt('What is Cloud Computing?')}
            className="whitespace-nowrap shrink-0 py-1.5 hover:text-slate-950 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          >
            Technology
          </button>
          <a
            href="/stats"
            onClick={(e) => {
              e.preventDefault();
              onOpenStats();
            }}
            className={`whitespace-nowrap shrink-0 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded ${
              activeView === 'stats'
                ? 'font-medium text-blue-700'
                : 'hover:text-slate-950'
            }`}
          >
            Stats
          </a>
        </nav>

        {/* Zone 3: Stats mobile shortcut + primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {activeView !== 'stats' && (
            <a
              href="/stats"
              onClick={(e) => {
                e.preventDefault();
                onOpenStats();
              }}
              aria-label="Open usage stats"
              className="md:hidden inline-flex min-h-[40px] items-center gap-1 rounded-full border border-slate-900/12 bg-white/55 px-3 py-2 text-xs font-medium text-slate-700 transition-all hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <BarChart3 className="w-3.5 h-3.5 text-slate-700 shrink-0" aria-hidden="true" />
              <span>Stats</span>
            </a>
          )}

          {activeView === 'stats' ? (
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex min-h-[40px] items-center rounded-full border border-slate-900/18 bg-white/65 px-4 sm:px-5 py-2 text-xs font-medium tracking-[0.08em] text-slate-900 uppercase transition-all whitespace-nowrap shrink-0 hover:border-slate-900/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Back to Chat
            </button>
          ) : hasMessages ? (
            <button
              type="button"
              onClick={onClearChat}
              aria-label="Clear chat"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-900/18 bg-white/65 px-4 py-2 text-xs font-medium tracking-[0.08em] text-slate-900 uppercase transition-all whitespace-nowrap shrink-0 hover:border-slate-900/35 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Trash2 className="w-3.5 h-3.5 text-slate-700 shrink-0" aria-hidden="true" />
              <span>Clear Chat</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartChatting}
              className="inline-flex min-h-[40px] items-center rounded-full border border-slate-900/18 bg-white/65 px-4 sm:px-5 py-2 text-xs font-medium tracking-[0.08em] text-slate-900 uppercase transition-all whitespace-nowrap shrink-0 hover:border-slate-900/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Start Chatting
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

