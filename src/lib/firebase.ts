import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export const signInWithGoogle = async () => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isWebView = /; wv\)/i.test(ua) || /appilix/i.test(ua);
  try {
    return await signInWithPopup(auth, googleAuthProvider);
  } catch (err: unknown) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (
      isWebView ||
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      code === 'auth/web-storage-unsupported'
    ) {
      throw new Error(
        'Google Sign-In popup is restricted inside the Android app view. Please sign in using your Email/Phone and Password above.',
      );
    }
    throw err;
  }
};
export const logOut = () => signOut(auth);

// In-memory server session token for Email/Password login (never persisted in Web Storage)
let serverSessionToken: string | null = null;

export function setServerSessionToken(token: string | null) {
  serverSessionToken = token;
}

export function getServerSessionToken(): string | null {
  return serverSessionToken;
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (serverSessionToken) {
    headers.set('Authorization', `Bearer ${serverSessionToken}`);
  } else {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) {
      throw new Error('Please sign in to continue.');
    }
    const token = await user.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
