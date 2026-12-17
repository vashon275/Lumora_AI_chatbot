import {
  doc,
  collection,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import type { FeedbackVote, ResponseSource } from '../types/chat';
import {
  ensureGuestAuth,
  getFirebaseAuth,
  getFirestoreDb,
  isFirebaseConfigured,
} from './firebase';

export const MAX_STORED_QUESTION_LENGTH = 300;

export interface UnansweredQuestionRecord {
  id: string;
  question: string;
  count: number;
  lastAsked: string;
}

export interface AdminStats {
  configured: boolean;
  totalQuestions: number;
  thumbsUp: number;
  thumbsDown: number;
  topUnanswered: UnansweredQuestionRecord[];
  error?: string;
}

const SESSION_ID_STORAGE_KEY = 'lumora_anonymous_session_id_v1';
let connectionChecked = false;

function handleFirestoreWarning(operationType: string, error: unknown): string {
  const message =
    error instanceof Error && error.message
      ? error.message
      : 'Firestore operation failed';
  // Never log full user messages, UIDs, emails, or personal data.
  console.warn(`Firestore ${operationType} skipped: ${message}`);
  return message;
}

async function ensureConnectionChecked(db: Firestore): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch {
    // Non-fatal startup check
  }
}

async function getAuthenticatedContext(): Promise<{
  db: Firestore;
  uid: string;
} | null> {
  const db = getFirestoreDb();
  const auth = getFirebaseAuth();
  if (!db || !auth) return null;

  const user = auth.currentUser ?? (await ensureGuestAuth());
  if (!user) return null;

  void ensureConnectionChecked(db);
  return { db, uid: user.uid };
}

export function isDatabaseConfigured(): boolean {
  return isFirebaseConfigured();
}

/**
 * Generates or retrieves an anonymous per-browser-session ID (no PII).
 */
export function getAnonymousSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,120}$/.test(existing)) {
      return existing;
    }
    const generated = `sess_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    sessionStorage.setItem(SESSION_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `sess_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
  }
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `id_${Date.now().toString(36)}`;
}

function createUnansweredDocId(question: string): string {
  const normalized = question.toLowerCase().trim().replace(/\s+/g, ' ');
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  const slug = normalized
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return sanitizeId(`uq_${slug || 'q'}_${hex}`);
}

export function clampStoredQuestion(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '-';
  return trimmed.length > MAX_STORED_QUESTION_LENGTH
    ? trimmed.slice(0, MAX_STORED_QUESTION_LENGTH)
    : trimmed;
}

function clampAnswer(value: string, maxLength = 8000): string {
  const trimmed = value.trim();
  if (!trimmed) return '-';
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function mapSourceToDb(
  source?: ResponseSource
): 'knowledge_base' | 'gemini' | 'fallback' {
  if (source === 'predefined') return 'knowledge_base';
  if (source === 'gemini') return 'gemini';
  return 'fallback';
}

export async function logChatInteraction(params: {
  question: string;
  answer: string;
  source?: ResponseSource;
}): Promise<void> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return;

  const logId = sanitizeId(
    `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  );

  try {
    await setDoc(doc(ctx.db, 'chat_logs', logId), {
      userId: ctx.uid,
      sessionId: getAnonymousSessionId(),
      question: clampStoredQuestion(params.question),
      answer: clampAnswer(params.answer),
      source: mapSourceToDb(params.source),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreWarning('create chat_logs', error);
  }
}

export async function submitFeedback(params: {
  messageId: string;
  question: string;
  answer: string;
  vote: FeedbackVote;
}): Promise<void> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return;

  const feedbackId = sanitizeId(params.messageId);

  try {
    await setDoc(doc(ctx.db, 'feedback', feedbackId), {
      userId: ctx.uid,
      messageId: feedbackId,
      question: clampStoredQuestion(params.question),
      answer: clampAnswer(params.answer),
      vote: params.vote,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreWarning('create feedback', error);
  }
}

export async function recordUnansweredQuestion(question: string): Promise<void> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) return;

  const cleanQuestion = clampStoredQuestion(question);
  const docId = createUnansweredDocId(cleanQuestion);
  const ref = doc(ctx.db, 'unanswered_questions', docId);
  const nowIso = new Date().toISOString();

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        question: cleanQuestion,
        count: 1,
        lastAsked: nowIso,
      });
    } else {
      const existingCount = Number(snap.data()?.count ?? 0);
      await updateDoc(ref, {
        count: existingCount + 1,
        lastAsked: nowIso,
      });
    }
  } catch (error) {
    handleFirestoreWarning('write unanswered_questions', error);
  }
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return {
      configured: false,
      totalQuestions: 0,
      thumbsUp: 0,
      thumbsDown: 0,
      topUnanswered: [],
    };
  }

  try {
    const [logsCountSnap, upCountSnap, downCountSnap, unansweredSnap] =
      await Promise.all([
        getCountFromServer(collection(ctx.db, 'chat_logs')),
        getCountFromServer(
          query(collection(ctx.db, 'feedback'), where('vote', '==', 'up'))
        ),
        getCountFromServer(
          query(collection(ctx.db, 'feedback'), where('vote', '==', 'down'))
        ),
        getDocs(
          query(
            collection(ctx.db, 'unanswered_questions'),
            orderBy('count', 'desc'),
            limit(10)
          )
        ),
      ]);

    const topUnanswered: UnansweredQuestionRecord[] = unansweredSnap.docs.map(
      (docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          question: typeof data.question === 'string' ? data.question : '',
          count: typeof data.count === 'number' ? data.count : 0,
          lastAsked: typeof data.lastAsked === 'string' ? data.lastAsked : '',
        };
      }
    );

    return {
      configured: true,
      totalQuestions: logsCountSnap.data().count,
      thumbsUp: upCountSnap.data().count,
      thumbsDown: downCountSnap.data().count,
      topUnanswered,
    };
  } catch (error) {
    const message = handleFirestoreWarning('list stats', error);
    return {
      configured: true,
      totalQuestions: 0,
      thumbsUp: 0,
      thumbsDown: 0,
      topUnanswered: [],
      error: message,
    };
  }
}
