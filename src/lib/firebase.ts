import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type UserCredential,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

const REDIRECT_ROLE_KEY = 'dm_google_redirect_role';

export function savePendingRedirectRole(role?: string | null) {
  try {
    if (role) {
      sessionStorage.setItem(REDIRECT_ROLE_KEY, role);
    } else {
      sessionStorage.removeItem(REDIRECT_ROLE_KEY);
    }
  } catch {
    // Ignore storage errors inside restricted WebViews
  }
}

export function consumePendingRedirectRole(): string | null {
  try {
    const val = sessionStorage.getItem(REDIRECT_ROLE_KEY);
    sessionStorage.removeItem(REDIRECT_ROLE_KEY);
    return val;
  } catch {
    return null;
  }
}

function getFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    return String((err as { code?: unknown }).code || '');
  }
  return '';
}

export function formatAuthError(err: unknown): string {
  const code = getFirebaseErrorCode(err);
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In did not complete because the sign-in window closed. On Android apps, please sign in using your Email/Phone and Password above, or try again.';
    case 'auth/popup-blocked':
      return 'Google Sign-In popup was blocked by this device. Please sign in using your Email/Phone and Password above.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please tap Login once and try again.';
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' && window.location?.hostname
          ? ` "${window.location.hostname}"`
          : '';
      return `Google Sign-In is not yet authorized for domain${host}. Add it in Firebase Console (${firebaseConfig.projectId}) → Authentication → Settings → Authorized domains, or sign in with Email/Phone and Password above.`;
    }
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'Google Sign-In is restricted in this Android app view. Please sign in using your Email/Phone and Password above.';
    case 'auth/network-request-failed':
      return 'Network error while signing in. Please check your internet connection and try again.';
    default:
      return err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
  }
}

function isAndroidDeviceOrWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /; wv\)/i.test(ua) ||
    /appilix/i.test(ua) ||
    /\bwv\b.*android/i.test(ua) ||
    (/android/i.test(ua) && !/firefox/i.test(ua))
  );
}

function isExplicitWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /; wv\)/i.test(ua) || /appilix/i.test(ua) || /\bwv\b.*android/i.test(ua);
}

export async function completeGoogleRedirectIfAny(): Promise<UserCredential | null> {
  try {
    return await getRedirectResult(auth);
  } catch (err) {
    const code = getFirebaseErrorCode(err);
    if (
      code &&
      code !== 'auth/no-auth-event' &&
      code !== 'auth/web-storage-unsupported'
    ) {
      throw new Error(formatAuthError(err));
    }
    return null;
  }
}

export const signInWithGoogle = async (targetRole?: string | null) => {
  // Explicit Android WebView / Appilix wrappers cannot reliably host Google OAuth popups
  if (isExplicitWebView()) {
    savePendingRedirectRole(targetRole);
    try {
      await signInWithRedirect(auth, googleAuthProvider);
      return;
    } catch (redirectErr: unknown) {
      savePendingRedirectRole(null);
      if (getFirebaseErrorCode(redirectErr) === 'auth/unauthorized-domain') {
        throw new Error(formatAuthError(redirectErr));
      }
      throw new Error(
        'Google Sign-In is restricted inside the Android app view. Please sign in using your Email/Phone and Password above.',
      );
    }
  }

  try {
    return await signInWithPopup(auth, googleAuthProvider);
  } catch (err: unknown) {
    const code = getFirebaseErrorCode(err);
    // In Appilix or Android browsers with custom User-Agent, popups close immediately with auth/popup-closed-by-user
    if (
      isAndroidDeviceOrWebView() &&
      (code === 'auth/popup-closed-by-user' ||
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment')
    ) {
      savePendingRedirectRole(targetRole);
      try {
        await signInWithRedirect(auth, googleAuthProvider);
        return;
      } catch (redirectErr: unknown) {
        savePendingRedirectRole(null);
        if (getFirebaseErrorCode(redirectErr) === 'auth/unauthorized-domain') {
          throw new Error(formatAuthError(redirectErr));
        }
        throw new Error(
          'Google Sign-In is restricted inside the Android app view. Please sign in using your Email/Phone and Password above.',
        );
      }
    }
    throw new Error(formatAuthError(err));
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
