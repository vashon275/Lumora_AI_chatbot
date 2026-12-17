import { getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  collection,
  getCountFromServer,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import type { FeedbackVote, ResponseSource } from '../types/chat';

interface AppletFirebaseConfig extends FirebaseOptions {
  firestoreDatabaseId?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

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

// Optional AI Studio provisioned config (empty object when absent in standalone setups)
const appletConfigModules = import.meta.glob<{ default: AppletFirebaseConfig }>(
  '/firebase-applet-config.json',
  { eager: true }
);

function resolveFirebaseConfig(): { options: FirebaseOptions; databaseId?: string } | null {
  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();

  if (envApiKey && envProjectId) {
    const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID?.trim() || undefined;
    return {
      options: {
        apiKey: envApiKey,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || undefined,
        projectId: envProjectId,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
        messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
        appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || undefined,
      },
      databaseId,
    };
  }

  const appletConfig = Object.values(appletConfigModules)[0]?.default;
  if (appletConfig?.apiKey && appletConfig?.projectId && appletConfig.projectId !== 'remixed-project-id') {
    return {
      options: {
        apiKey: appletConfig.apiKey,
        authDomain: appletConfig.authDomain,
        projectId: appletConfig.projectId,
        storageBucket: appletConfig.storageBucket,
        messagingSenderId: appletConfig.messagingSenderId,
        appId: appletConfig.appId,
      },
      databaseId: appletConfig.firestoreDatabaseId || undefined,
    };
  }

  return null;
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let initAttempted = false;
let warnedMissingConfig = false;

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  let authInfo: FirestoreErrorInfo['authInfo'] = {};
  try {
    if (cachedApp) {
      const auth = getAuth(cachedApp);
      const user = auth.currentUser;
      authInfo = {
        userId: user?.uid ?? null,
        email: user?.email ?? null,
        emailVerified: user?.emailVerified ?? null,
        isAnonymous: user?.isAnonymous ?? null,
        tenantId: user?.tenantId ?? null,
        providerInfo:
          user?.providerData?.map((provider) => ({
            providerId: provider.providerId,
            email: provider.email,
          })) || [],
      };
    }
  } catch {
    // Auth is optional in anonymous chat mode
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo,
  };

  console.warn('Firestore operation skipped:', JSON.stringify(errInfo));
  return errInfo;
}

async function testConnection(db: Firestore): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore connection check: client appears offline or unconfigured.');
    }
  }
}

function getDbInstance(): Firestore | null {
  if (cachedDb) return cachedDb;
  if (initAttempted) return null;
  initAttempted = true;

  const resolved = resolveFirebaseConfig();
  if (!resolved) {
    if (!warnedMissingConfig) {
      warnedMissingConfig = true;
      console.warn('Firebase configuration not found; Firestore logging is disabled.');
    }
    return null;
  }

  try {
    cachedApp =
      getApps().length > 0 ? getApps()[0] : initializeApp(resolved.options);
    cachedDb = resolved.databaseId
      ? getFirestore(cachedApp, resolved.databaseId)
      : getFirestore(cachedApp);
    void testConnection(cachedDb);
    return cachedDb;
  } catch (error) {
    console.warn('Failed to initialize Firebase Firestore:', error);
    cachedDb = null;
    return null;
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(resolveFirebaseConfig());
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
  // FNV-1a 32-bit hash for deterministic collision-resistant ID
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

function clampString(value: string, maxLength: number): string {
  const trimmed = value.trim();
  if (!trimmed) return '-';
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function mapSourceToDb(source?: ResponseSource): 'knowledge_base' | 'gemini' | 'fallback' {
  if (source === 'predefined') return 'knowledge_base';
  if (source === 'gemini') return 'gemini';
  return 'fallback';
}

export async function logChatInteraction(params: {
  question: string;
  answer: string;
  source?: ResponseSource;
}): Promise<void> {
  const db = getDbInstance();
  if (!db) return;

  const logId = sanitizeId(
    `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
  );
  const path = `chat_logs/${logId}`;

  try {
    await setDoc(doc(db, 'chat_logs', logId), {
      sessionId: getAnonymousSessionId(),
      question: clampString(params.question, 2000),
      answer: clampString(params.answer, 8000),
      source: mapSourceToDb(params.source),
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitFeedback(params: {
  messageId: string;
  question: string;
  answer: string;
  vote: FeedbackVote;
}): Promise<void> {
  const db = getDbInstance();
  if (!db) return;

  const feedbackId = sanitizeId(params.messageId);
  const path = `feedback/${feedbackId}`;

  try {
    await setDoc(doc(db, 'feedback', feedbackId), {
      messageId: feedbackId,
      question: clampString(params.question, 2000),
      answer: clampString(params.answer, 8000),
      vote: params.vote,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function recordUnansweredQuestion(question: string): Promise<void> {
  const db = getDbInstance();
  if (!db) return;

  const cleanQuestion = clampString(question, 500);
  const docId = createUnansweredDocId(cleanQuestion);
  const ref = doc(db, 'unanswered_questions', docId);
  const path = `unanswered_questions/${docId}`;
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
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const db = getDbInstance();
  if (!db) {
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
        getCountFromServer(collection(db, 'chat_logs')),
        getCountFromServer(
          query(collection(db, 'feedback'), where('vote', '==', 'up'))
        ),
        getCountFromServer(
          query(collection(db, 'feedback'), where('vote', '==', 'down'))
        ),
        getDocs(
          query(
            collection(db, 'unanswered_questions'),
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
    const info = handleFirestoreError(error, OperationType.LIST, 'stats');
    return {
      configured: true,
      totalQuestions: 0,
      thumbsUp: 0,
      thumbsDown: 0,
      topUnanswered: [],
      error: info.error,
    };
  }
}
