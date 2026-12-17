import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  HelpCircle,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { fetchAdminStats, type AdminStats } from '../lib/db';

interface StatsViewProps {
  onBackToChat: () => void;
  isAdmin: boolean;
  adminChecked: boolean;
  authLoading: boolean;
  isGuest: boolean;
  onSignIn: () => void;
}

function formatTimestamp(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function StatsView({
  onBackToChat,
  isAdmin,
  adminChecked,
  authLoading,
  isGuest,
  onSignIn,
}: StatsViewProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    const result = await fetchAdminStats();
    setStats(result);
    setLoading(false);
  }, [isAdmin]);

  useEffect(() => {
    if (adminChecked && isAdmin) {
      void loadStats();
    } else if (adminChecked && !isAdmin) {
      setLoading(false);
    }
  }, [adminChecked, isAdmin, loadStats]);

  if (authLoading || !adminChecked) {
    return (
      <section
        aria-label="Checking stats permissions"
        className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6"
      >
        <div className="lumora-glass-card rounded-2xl p-8 text-center text-sm text-slate-600">
          Verifying administrator access...
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section
        aria-label="Access denied"
        className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6"
      >
        <div className="lumora-glass-card rounded-2xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-normal tracking-tight text-slate-950">
            Access denied
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Usage analytics and logs are restricted to authorized administrator accounts.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {isGuest && (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex min-h-[40px] items-center rounded-full bg-slate-950 px-5 py-2 text-xs font-medium tracking-[0.06em] text-white uppercase transition-colors hover:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Sign in with Google
              </button>
            )}
            <button
              type="button"
              onClick={onBackToChat}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-slate-900/18 bg-white/75 px-5 py-2 text-xs font-medium tracking-[0.06em] text-slate-900 uppercase transition-all hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Chat</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Analytics and unanswered questions"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10"
    >
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToChat}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.06em] text-slate-600 uppercase transition-colors hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Chat</span>
          </button>
          <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-slate-950">
            Lumora Usage Overview
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Anonymous conversation volume, reply feedback, and frequent unanswered questions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadStats()}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-slate-900/15 bg-white/75 px-4 py-2 text-xs font-medium tracking-[0.06em] text-slate-900 uppercase shadow-xs transition-all hover:border-slate-900/30 hover:bg-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {stats && !stats.configured && (
        <div className="lumora-glass-card mb-6 rounded-2xl p-5 text-sm text-slate-700">
          Firebase Firestore is not configured in this environment. Set the optional{' '}
          <code className="rounded bg-slate-900/6 px-1.5 py-0.5 font-mono text-xs text-blue-900">
            VITE_FIREBASE_*
          </code>{' '}
          environment variables to enable persistent analytics and unanswered-question tracking.
        </div>
      )}

      {stats?.error && (
        <div
          role="alert"
          className="mb-6 rounded-2xl border border-amber-600/25 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 backdrop-blur-md"
        >
          Could not load Firestore analytics right now. Chat remains fully operational.
        </div>
      )}

      {/* Primary KPI row */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="lumora-glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-[0.08em] text-slate-500 uppercase">
              Total Questions
            </span>
            <MessageSquare className="h-4 w-4 text-blue-700" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-4xl font-light tracking-tight text-slate-950 tabular-nums">
            {loading && !stats ? '—' : stats?.totalQuestions ?? 0}
          </p>
        </div>

        <div className="lumora-glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-[0.08em] text-slate-500 uppercase">
              Thumbs Up
            </span>
            <ThumbsUp className="h-4 w-4 text-blue-700" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-4xl font-light tracking-tight text-slate-950 tabular-nums">
            {loading && !stats ? '—' : stats?.thumbsUp ?? 0}
          </p>
        </div>

        <div className="lumora-glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-[0.08em] text-slate-500 uppercase">
              Thumbs Down
            </span>
            <ThumbsDown className="h-4 w-4 text-rose-700" aria-hidden="true" />
          </div>
          <p className="mt-3 font-display text-4xl font-light tracking-tight text-slate-950 tabular-nums">
            {loading && !stats ? '—' : stats?.thumbsDown ?? 0}
          </p>
        </div>
      </div>

      {/* Top 10 Unanswered Questions */}
      <div className="lumora-glass-card overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-1.5 border-b border-slate-900/8 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
            <h2 className="font-display text-lg font-medium text-slate-950">
              Top 10 Unanswered Questions
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Candidates for knowledge base expansion
          </span>
        </div>

        {loading && !stats ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Loading statistics...
          </div>
        ) : !stats || stats.topUnanswered.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No unanswered questions recorded yet. Questions routed past the local knowledge base appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-900/8 text-xs font-medium tracking-[0.06em] text-slate-500 uppercase">
                  <th className="px-5 py-3 sm:px-6">Question</th>
                  <th className="px-4 py-3 text-right">Asked</th>
                  <th className="px-5 py-3 text-right sm:px-6">Last Asked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6">
                {stats.topUnanswered.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-white/45"
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-800 sm:px-6">
                      {item.question}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-blue-800 tabular-nums">
                      {item.count}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-500 whitespace-nowrap tabular-nums sm:px-6">
                      {formatTimestamp(item.lastAsked)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
