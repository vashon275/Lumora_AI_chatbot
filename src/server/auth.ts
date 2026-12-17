import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export interface VerifiedTokenPayload {
  uid: string;
}

export type TokenVerifierFn = (token: string) => Promise<VerifiedTokenPayload>;

export type AuthCheckResult =
  | { ok: true; uid: string }
  | { ok: false; status: 401; error: string };

let cachedAdminApp: App | null = null;

function getFirebaseAdminConfig(): {
  projectId: string;
  clientEmail: string;
  privateKey: string;
} | null {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (!projectId || !clientEmail || !rawPrivateKey) {
    return null;
  }

  return {
    projectId,
    clientEmail,
    privateKey: rawPrivateKey.replace(/\\n/g, '\n'),
  };
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(getFirebaseAdminConfig());
}

function getAdminApp(): App | null {
  if (cachedAdminApp) return cachedAdminApp;

  const existing = getApps();
  if (existing.length > 0) {
    cachedAdminApp = existing[0];
    return cachedAdminApp;
  }

  const config = getFirebaseAdminConfig();
  if (!config) {
    return null;
  }

  cachedAdminApp = initializeApp({
    credential: cert({
      projectId: config.projectId,
      clientEmail: config.clientEmail,
      privateKey: config.privateKey,
    }),
  });
  return cachedAdminApp;
}

export async function verifyFirebaseIdToken(
  token: string
): Promise<VerifiedTokenPayload> {
  const app = getAdminApp();
  if (!app) {
    throw new Error('Firebase Admin credentials are not configured.');
  }
  const decoded = await getAuth(app).verifyIdToken(token);
  if (!decoded?.uid) {
    throw new Error('Decoded token missing uid.');
  }
  return { uid: decoded.uid };
}

export function extractBearerToken(
  authHeader: string | null | undefined
): string | null {
  if (typeof authHeader !== 'string') return null;
  const trimmed = authHeader.trim();
  const match = /^Bearer\s+(\S+)$/i.exec(trimmed);
  if (!match) return null;
  const token = match[1]?.trim();
  return token && token.length > 0 ? token : null;
}

export function parseAdminUids(raw: string | undefined = process.env.ADMIN_UIDS): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
  );
}

export function isAdminUid(
  uid: string,
  adminUidsRaw: string | undefined = process.env.ADMIN_UIDS
): boolean {
  if (!uid) return false;
  return parseAdminUids(adminUidsRaw).has(uid);
}

export function createAuthMiddleware(
  verifyFn: TokenVerifierFn = verifyFirebaseIdToken
) {
  return async (
    authHeader: string | null | undefined
  ): Promise<AuthCheckResult> => {
    const token = extractBearerToken(authHeader);
    if (!token) {
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized: missing or invalid authentication token.',
      };
    }

    try {
      const decoded = await verifyFn(token);
      if (!decoded?.uid) {
        return {
          ok: false,
          status: 401,
          error: 'Unauthorized: missing or invalid authentication token.',
        };
      }
      return { ok: true, uid: decoded.uid };
    } catch {
      return {
        ok: false,
        status: 401,
        error: 'Unauthorized: missing or invalid authentication token.',
      };
    }
  };
}

export const verifyRequestAuth = createAuthMiddleware();
