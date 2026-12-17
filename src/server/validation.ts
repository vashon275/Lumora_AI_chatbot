export const MAX_MESSAGE_LENGTH = 500;
export const MAX_HISTORY_TURNS = 8;
export const MAX_HISTORY_TURN_LENGTH = 500;

export interface ValidatedHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ValidatedChatInput {
  message: string;
  history: ValidatedHistoryTurn[];
}

export type ValidationResult =
  | { ok: true; data: ValidatedChatInput }
  | { ok: false; error: string };

export function validateChatRequestBody(rawBody: unknown): ValidationResult {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const body = rawBody as Record<string, unknown>;
  if (typeof body.message !== 'string') {
    return { ok: false, error: 'Message must be a string.' };
  }

  const message = body.message.trim();
  if (message.length < 1 || message.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters.`,
    };
  }

  const rawHistory = body.history;
  if (rawHistory === undefined) {
    return { ok: true, data: { message, history: [] } };
  }

  if (!Array.isArray(rawHistory)) {
    return { ok: false, error: 'History must be an array.' };
  }

  if (rawHistory.length > MAX_HISTORY_TURNS) {
    return {
      ok: false,
      error: `History cannot exceed ${MAX_HISTORY_TURNS} turns.`,
    };
  }

  const validatedHistory: ValidatedHistoryTurn[] = [];
  for (const item of rawHistory) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, error: 'Each history turn must be an object.' };
    }
    const turn = item as Record<string, unknown>;
    if (turn.role !== 'user' && turn.role !== 'assistant') {
      return {
        ok: false,
        error: 'Each history turn role must be "user" or "assistant".',
      };
    }
    if (typeof turn.content !== 'string') {
      return { ok: false, error: 'Each history turn content must be a string.' };
    }
    const trimmedContent = turn.content.trim();
    if (
      trimmedContent.length < 1 ||
      trimmedContent.length > MAX_HISTORY_TURN_LENGTH
    ) {
      return {
        ok: false,
        error: `Each history turn must be between 1 and ${MAX_HISTORY_TURN_LENGTH} characters.`,
      };
    }
    validatedHistory.push({
      role: turn.role,
      content: trimmedContent,
    });
  }

  return {
    ok: true,
    data: {
      message,
      history: validatedHistory,
    },
  };
}
