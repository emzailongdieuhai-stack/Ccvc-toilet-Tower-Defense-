import { initializeApp, type FirebaseOptions } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import appletFirebaseConfig from '../firebase-applet-config.json';

const env = import.meta.env;
const envProjectId = env.VITE_FIREBASE_PROJECT_ID?.trim();
const envApiKey = env.VITE_FIREBASE_API_KEY?.trim();
const useEnvConfig = Boolean(envProjectId && envApiKey);

const resolvedFirebaseConfig: FirebaseOptions = useEnvConfig
  ? {
      apiKey: envApiKey,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || `${envProjectId}.firebaseapp.com`,
      databaseURL:
        env.VITE_FIREBASE_DATABASE_URL?.trim() ||
        `https://${envProjectId}-default-rtdb.firebaseio.com`,
      projectId: envProjectId,
      storageBucket:
        env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || `${envProjectId}.firebasestorage.app`,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || undefined,
      appId: env.VITE_FIREBASE_APP_ID?.trim() || undefined,
    }
  : {
      ...appletFirebaseConfig,
      ...(env.VITE_FIREBASE_DATABASE_URL?.trim()
        ? { databaseURL: env.VITE_FIREBASE_DATABASE_URL.trim() }
        : {}),
    };

export const activeFirebaseProjectId =
  resolvedFirebaseConfig.projectId || appletFirebaseConfig.projectId;

const resolvedDatabaseId = useEnvConfig
  ? env.VITE_FIREBASE_DATABASE_ID?.trim() || ''
  : appletFirebaseConfig.firestoreDatabaseId || '';

const app = initializeApp(resolvedFirebaseConfig);

export const db = resolvedDatabaseId
  ? getFirestore(app, resolvedDatabaseId)
  : getFirestore(app);
export const auth = getAuth(app);

// Keep Google Sign-In session persisted locally across reloads and browser restarts
export const authPersistenceReady: Promise<void> = setPersistence(
  auth,
  browserLocalPersistence,
).catch(() => {
  // Fallback to default persistence if restricted by browser mode
});

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export async function signInWithGoogle(): Promise<User> {
  await authPersistenceReady;
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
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
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
