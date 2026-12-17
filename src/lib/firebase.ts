import {
  getApps,
  initializeApp,
  type FirebaseApp,
  type FirebaseOptions,
} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

interface AppletFirebaseConfig extends FirebaseOptions {
  firestoreDatabaseId?: string;
}

const appletConfigModules = import.meta.glob<{ default: AppletFirebaseConfig }>(
  '/firebase-applet-config.json',
  { eager: true }
);

function resolveFirebaseConfig(): {
  options: FirebaseOptions;
  databaseId?: string;
} | null {
  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();

  if (envApiKey && envProjectId) {
    const databaseId =
      import.meta.env.VITE_FIREBASE_DATABASE_ID?.trim() || undefined;
    return {
      options: {
        apiKey: envApiKey,
        authDomain:
          import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || undefined,
        projectId: envProjectId,
        storageBucket:
          import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || undefined,
        messagingSenderId:
          import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
        appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || undefined,
      },
      databaseId,
    };
  }

  const appletConfig = Object.values(appletConfigModules)[0]?.default;
  if (
    appletConfig?.apiKey &&
    appletConfig?.projectId &&
    appletConfig.projectId !== 'remixed-project-id'
  ) {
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
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let initAttempted = false;
let guestSignInPromise: Promise<User | null> | null = null;

function ensureInitialized(): {
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
} {
  if (initAttempted) {
    return { app: cachedApp, auth: cachedAuth, db: cachedDb };
  }
  initAttempted = true;

  const resolved = resolveFirebaseConfig();
  if (!resolved) {
    return { app: null, auth: null, db: null };
  }

  try {
    cachedApp =
      getApps().length > 0 ? getApps()[0] : initializeApp(resolved.options);
    cachedAuth = getAuth(cachedApp);
    cachedDb = resolved.databaseId
      ? getFirestore(cachedApp, resolved.databaseId)
      : getFirestore(cachedApp);
  } catch {
    cachedApp = null;
    cachedAuth = null;
    cachedDb = null;
  }

  return { app: cachedApp, auth: cachedAuth, db: cachedDb };
}

export function isFirebaseConfigured(): boolean {
  return Boolean(resolveFirebaseConfig());
}

export function getFirebaseAuth(): Auth | null {
  return ensureInitialized().auth;
}

export function getFirestoreDb(): Firestore | null {
  return ensureInitialized().db;
}

export async function ensureGuestAuth(): Promise<User | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;

  if (auth.currentUser) {
    return auth.currentUser;
  }

  if (!guestSignInPromise) {
    guestSignInPromise = (async () => {
      try {
        await auth.authStateReady();
        if (auth.currentUser) {
          return auth.currentUser;
        }
        const credential = await signInAnonymously(auth);
        return credential.user;
      } catch {
        return null;
      } finally {
        guestSignInPromise = null;
      }
    })();
  }

  return guestSignInPromise;
}

export async function getClientIdToken(
  forceRefresh = false
): Promise<string | null> {
  const auth = getFirebaseAuth();
  if (!auth) return null;

  const user = auth.currentUser ?? (await ensureGuestAuth());
  if (!user) return null;

  try {
    return await user.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new Error('Firebase authentication is not configured.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  return credential.user;
}

export async function signOutAndContinueAsGuest(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;

  await signOut(auth);
  await ensureGuestAuth();
}

export function subscribeAuthState(
  callback: (user: User | null) => void
): () => void {
  const auth = getFirebaseAuth();
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(auth, callback);
}
