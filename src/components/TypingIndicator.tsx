export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="Lumora AI is typing"
      className="animate-message-rise flex justify-start"
    >
      <div className="lumora-glass-card inline-flex items-center gap-3 rounded-2xl rounded-bl-sm px-4 py-3 text-sm text-slate-700">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="typing-dot-1 h-2 w-2 rounded-full bg-slate-900" />
          <span className="typing-dot-2 h-2 w-2 rounded-full bg-blue-700" />
          <span className="typing-dot-3 h-2 w-2 rounded-full bg-sky-500" />
        </div>
        <span className="text-xs text-slate-600">Lumora AI is thinking...</span>
      </div>
    </div>
  );
}
