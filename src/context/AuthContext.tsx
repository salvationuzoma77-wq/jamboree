import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, enableNetwork, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  clearWorkspaceAccessToken,
  db,
  getWorkspaceAccessToken,
  googleProvider,
  handleFirestoreError,
  OperationType,
  setWorkspaceAccessToken,
} from '../lib/firebase';
import {
  backfillEventAttendeesIfNeeded,
  backfillEventCapacitiesIfNeeded,
  seedSampleEventsIfNeeded,
} from '../services/eventsService';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signingIn: boolean;
  hasWorkspaceToken: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  connectWorkspaceAccess: () => Promise<string | null>;
  getAccessToken: () => string | null;
  invalidateWorkspaceToken: () => void;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isTransientOfflineError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = (error as { code?: string }).code;
  const message = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    message.includes('the client is offline') ||
    message.includes('network-request-failed')
  );
}

async function syncUserProfileOnce(
  firebaseUser: User,
  displayName: string,
  email: string,
  photoURL: string,
): Promise<void> {
  const userRef = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    await setDoc(userRef, {
      uid: firebaseUser.uid,
      displayName,
      email,
      photoURL,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const existing = snap.data();
    if (
      existing.displayName !== displayName ||
      existing.email !== email ||
      existing.photoURL !== photoURL
    ) {
      await updateDoc(userRef, {
        displayName,
        email,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  }
}

async function syncUserProfile(firebaseUser: User): Promise<void> {
  const userPath = `users/${firebaseUser.uid}`;
  const displayName = (firebaseUser.displayName || 'Oakridge Student').slice(0, 80);
  const email = (firebaseUser.email || '').slice(0, 160);
  const photoURL = (firebaseUser.photoURL || '').slice(0, 500);

  if (!email) return;

  try {
    await syncUserProfileOnce(firebaseUser, displayName, email, photoURL);
  } catch (error) {
    if (isTransientOfflineError(error)) {
      try {
        await enableNetwork(db);
        await syncUserProfileOnce(firebaseUser, displayName, email, photoURL);
        return;
      } catch (retryError) {
        handleFirestoreError(retryError, OperationType.WRITE, userPath);
      }
    }
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

async function resolveAdminStatus(firebaseUser: User): Promise<boolean> {
  if (!firebaseUser.emailVerified) return false;
  if (firebaseUser.email === BOOTSTRAP_ADMIN_EMAIL) {
    return true;
  }
  const adminPath = `admins/${firebaseUser.uid}`;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
    return adminSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [hasWorkspaceToken, setHasWorkspaceToken] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        clearWorkspaceAccessToken();
        setHasWorkspaceToken(false);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      setHasWorkspaceToken(Boolean(getWorkspaceAccessToken()));

      try {
        const adminStatus = await resolveAdminStatus(nextUser);
        setIsAdmin(adminStatus);
        await syncUserProfile(nextUser);
        if (adminStatus) {
          await seedSampleEventsIfNeeded(nextUser.uid);
          await backfillEventCapacitiesIfNeeded();
          await backfillEventAttendeesIfNeeded();
        }
      } catch (err) {
        console.error('Auth initialization warning:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken ?? null;
      setWorkspaceAccessToken(token);
      setHasWorkspaceToken(Boolean(token));
      return true;
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return false;
      }
      setAuthError('Could not complete Google Sign-In. Please try again.');
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const connectWorkspaceAccess = useCallback(async (): Promise<string | null> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken ?? null;
      setWorkspaceAccessToken(token);
      setHasWorkspaceToken(Boolean(token));
      return token;
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      setAuthError('Could not connect Gmail and Google Calendar permissions. Please try again.');
      return null;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const getAccessToken = useCallback((): string | null => {
    return getWorkspaceAccessToken();
  }, []);

  const invalidateWorkspaceToken = useCallback(() => {
    clearWorkspaceAccessToken();
    setHasWorkspaceToken(false);
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    clearWorkspaceAccessToken();
    setHasWorkspaceToken(false);
    await signOut(auth);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        signingIn,
        hasWorkspaceToken,
        authError,
        signInWithGoogle,
        connectWorkspaceAccess,
        getAccessToken,
        invalidateWorkspaceToken,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
