import { ArrowUpRight } from 'lucide-react';
import { KNOWLEDGE_BASE, SUGGESTED_QUESTIONS } from '../lib/knowledgeBase';

interface WelcomeScreenProps {
  onSelectQuestion: (question: string) => void;
}

const CARD_DELAYS = [
  '[animation-delay:120ms]',
  '[animation-delay:170ms]',
  '[animation-delay:220ms]',
  '[animation-delay:270ms]',
  '[animation-delay:320ms]',
  '[animation-delay:370ms]',
];

export function WelcomeScreen({ onSelectQuestion }: WelcomeScreenProps) {
  return (
    <section
      aria-label="Welcome to Lumora AI"
      className="mx-auto flex w-full max-w-6xl flex-col justify-between px-4 sm:px-8 pt-6 pb-8 sm:pt-12 sm:pb-10"
    >
      {/* Asymmetric Editorial Hero matching the architectural reference */}
      <div className="max-w-3xl">
        <h1 className="animate-cinematic-title font-display text-[clamp(2.5rem,5.4vw,4.75rem)] font-light tracking-[-0.03em] leading-[1.03] text-slate-950 text-balance">
          Ask, explore &amp; converse with Lumora AI.
        </h1>

        <p className="animate-cinematic-sub mt-4 sm:mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-slate-600">
          Your intelligent assistant for Artificial Intelligence, programming, technology, and
          general knowledge—paired with voice dictation and Gemini reasoning.
        </p>
      </div>

      {/* Suggested questions grid in frosted glass cards */}
      <div className="mt-8 sm:mt-10">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SUGGESTED_QUESTIONS.map((item, idx) => (
            <button
              key={item.question}
              type="button"
              onClick={() => onSelectQuestion(item.question)}
              className={`animate-card-enter ${CARD_DELAYS[idx] ?? ''} lumora-glass-card group relative overflow-hidden flex flex-col justify-between rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/90 hover:shadow-[0_18px_38px_-14px_rgba(37,99,235,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-blue-400/10 to-transparent transition-transform duration-500 group-hover:translate-x-full"
              />
              <div className="relative flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-blue-700">
                  {item.category}
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-900 shrink-0"
                  aria-hidden="true"
                />
              </div>
              <span className="relative mt-2 text-sm font-medium leading-snug text-slate-900">
                {item.question}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Architectural capability footer strip matching the reference rhythm */}
      <div className="animate-cinematic-metrics mt-8 sm:mt-10 flex flex-wrap items-baseline gap-x-10 gap-y-4">
        <div>
          <div className="font-display text-2xl sm:text-3xl font-light tracking-tight text-slate-950 tabular-nums">
            {KNOWLEDGE_BASE.length}+
          </div>
          <div className="mt-0.5 text-[11px] font-medium tracking-[0.14em] text-slate-500 uppercase">
            Curated Answers
          </div>
        </div>
        <div>
          <div className="font-display text-2xl sm:text-3xl font-light tracking-tight text-slate-950 tabular-nums">
            5
          </div>
          <div className="mt-0.5 text-[11px] font-medium tracking-[0.14em] text-slate-500 uppercase">
            Core Domains
          </div>
        </div>
        <div>
          <div className="font-display text-2xl sm:text-3xl font-light tracking-tight text-slate-950">
            Voice + AI
          </div>
          <div className="mt-0.5 text-[11px] font-medium tracking-[0.14em] text-slate-500 uppercase">
            Speech &amp; Gemini
          </div>
        </div>
      </div>
    </section>
  );
}
