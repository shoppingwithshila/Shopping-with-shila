import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ADMIN_EMAIL, BLOGGER_SCOPE } from '../types/store';

const app = initializeApp(firebaseConfig);

const databaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-257c9aa9-7842-4bda-92b4-4946d3dec589';

export const db = getFirestore(app, databaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope(BLOGGER_SCOPE);
googleProvider.setCustomParameters({ prompt: 'select_account' });

// In-memory only: never persisted to localStorage or sessionStorage.
let cachedBloggerAccessToken: string | null = null;
let isSigningIn = false;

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
  path: string | null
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

export function isVerifiedAdminUser(user: User | null): boolean {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    typeof user.email === 'string' &&
    user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

export function initAuth(
  onAuthChange: (user: User | null, isAdmin: boolean, bloggerToken: string | null) => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedBloggerAccessToken = null;
      onAuthChange(null, false, null);
      return;
    }

    const authorized = isVerifiedAdminUser(user);
    if (!authorized && !isSigningIn) {
      cachedBloggerAccessToken = null;
      void signOut(auth);
      onAuthChange(null, false, null);
      return;
    }

    onAuthChange(user, authorized, authorized ? cachedBloggerAccessToken : null);
  });
}

export async function adminGoogleSignIn(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;

    if (!isVerifiedAdminUser(user)) {
      cachedBloggerAccessToken = null;
      await signOut(auth);
      throw new Error(
        `Access denied. Only the verified administrator account (${ADMIN_EMAIL}) is authorized.`
      );
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedBloggerAccessToken = credential?.accessToken ?? null;

    return { user, accessToken: cachedBloggerAccessToken };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'auth/unauthorized-domain') {
      throw new Error(
        `This domain (${window.location.hostname}) is not yet authorized in Firebase Authentication. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
      );
    }
    if (code === 'auth/popup-blocked') {
      throw new Error(
        'Your browser blocked the Google Sign-In popup. Please allow pop-ups for this site and try again.'
      );
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('Google Sign-In window was closed before completing login.');
    }
    throw err;
  } finally {
    isSigningIn = false;
  }
}

export function getBloggerAccessToken(): string | null {
  return cachedBloggerAccessToken;
}

export async function logoutAdmin(): Promise<void> {
  cachedBloggerAccessToken = null;
  await signOut(auth);
}
