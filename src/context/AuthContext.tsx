import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  auth,
  googleProvider,
  appleProvider,
  signInWithPopup,
  fbSignOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  fbUpdateProfile,
  sendPasswordResetEmail,
  FirebaseUser,
} from '../lib/firebase';
import { UserProfile } from '../types/user';
import { fetchUserProfile, saveUserProfile, updateUserProfile } from '../services/userService';

interface AuthContextValue {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  authReady: boolean;
  isLoading: boolean;
  error: string | null;
  clearError: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithApple: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, pass: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfileData: (partial: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const syncBackendUser = useCallback(async (fbUser: FirebaseUser, profileData?: Partial<UserProfile>) => {
    try {
      const idToken = await fbUser.getIdToken();
      await fetch('/api/user/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          displayName: profileData?.displayName ?? fbUser.displayName ?? '',
          phone: profileData?.phone,
          address: profileData?.address,
          zone: profileData?.zone,
          provider: profileData?.provider ?? fbUser.providerData?.[0]?.providerId ?? 'password',
        }),
      });
    } catch {
      // non-fatal background sync
    }
  }, []);

  const syncProfile = useCallback(async (fbUser: FirebaseUser, providerHint?: string) => {
    try {
      let existing = await fetchUserProfile(fbUser.uid);
      if (!existing) {
        const newProfile: UserProfile = {
          id: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Client'),
          photoURL: fbUser.photoURL || undefined,
          provider: providerHint || fbUser.providerData?.[0]?.providerId || 'password',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          wishlist: [],
        };
        await saveUserProfile(newProfile);
        existing = newProfile;
      }
      setProfile(existing);
      void syncBackendUser(fbUser, existing);
    } catch (err) {
      console.warn('Could not sync user profile with Firestore:', err);
      const fallback: UserProfile = {
        id: fbUser.uid,
        email: fbUser.email || '',
        displayName: fbUser.displayName || 'Maison Client',
        photoURL: fbUser.photoURL || undefined,
        provider: providerHint || fbUser.providerData?.[0]?.providerId || 'password',
      };
      setProfile(fallback);
      void syncBackendUser(fbUser, fallback);
    }
  }, [syncBackendUser]);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        await syncProfile(fbUser);
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, [syncProfile]);

  const loginWithGoogle = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        await syncProfile(result.user, 'google.com');
      }
    } catch (err: unknown) {
      console.error('Google sign-in error:', err);
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setError('Google sign-in was closed before completing.');
      } else if (code === 'auth/cancelled-popup-request') {
        // user clicked multiple times, ignore
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to authenticate with Google. Please try again.'
        );
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [syncProfile]);

  const loginWithApple = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, appleProvider);
      if (result.user) {
        await syncProfile(result.user, 'apple.com');
      }
    } catch (err: unknown) {
      console.error('Apple sign-in error:', err);
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setError('Apple sign-in was cancelled.');
      } else if (
        code === 'auth/configuration-not-found' ||
        code === 'auth/operation-not-allowed'
      ) {
        setError(
          'Apple Sign In requires an Apple Developer Services Key in the Firebase Console. You can also sign in with Google or Email.'
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to authenticate with Apple. Please try again.'
        );
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [syncProfile]);

  const loginWithEmail = useCallback(
    async (email: string, pass: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await signInWithEmailAndPassword(auth, email.trim(), pass);
        if (result.user) {
          await syncProfile(result.user, 'password');
        }
      } catch (err: unknown) {
        console.error('Email sign-in error:', err);
        const code = (err as { code?: string })?.code;
        if (
          code === 'auth/user-not-found' ||
          code === 'auth/wrong-password' ||
          code === 'auth/invalid-credential'
        ) {
          setError('Invalid email or password. Please verify your credentials.');
        } else if (code === 'auth/invalid-email') {
          setError('Please provide a valid email address.');
        } else {
          setError(
            err instanceof Error ? err.message : 'Unable to sign in. Please try again.'
          );
        }
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [syncProfile]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, pass: string) => {
      setIsLoading(true);
      setError(null);
      try {
        if (!name.trim()) throw new Error('Please provide your full name.');
        if (pass.length < 6)
          throw new Error('Password must contain at least 6 characters.');

        const result = await createUserWithEmailAndPassword(auth, email.trim(), pass);
        if (result.user) {
          try {
            await fbUpdateProfile(result.user, { displayName: name.trim() });
          } catch {
            // non-fatal
          }
          const initialProfile: UserProfile = {
            id: result.user.uid,
            email: result.user.email || email.trim(),
            displayName: name.trim(),
            provider: 'password',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            wishlist: [],
          };
          await saveUserProfile(initialProfile);
          setProfile(initialProfile);
          void syncBackendUser(result.user, initialProfile);
        }
      } catch (err: unknown) {
        console.error('Registration error:', err);
        const code = (err as { code?: string })?.code;
        if (code === 'auth/email-already-in-use') {
          setError('An account with this email already exists. Please sign in instead.');
        } else if (code === 'auth/weak-password') {
          setError('Password is too weak. Please use at least 6 characters.');
        } else {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to create account. Please try again.'
          );
        }
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [syncBackendUser]
  );

  const resetPassword = useCallback(async (email: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your email address above first to receive a reset link.');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/user-not-found') {
        setError('No account found with that email address.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to send reset email.');
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await fbSignOut(auth);
      setUser(null);
      setProfile(null);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateProfileData = useCallback(
    async (partial: Partial<UserProfile>) => {
      if (!user) return;
      setIsLoading(true);
      setError(null);
      try {
        await updateUserProfile(user.uid, partial);
        setProfile((prev) => (prev ? { ...prev, ...partial } : null));
        void syncBackendUser(user, partial);
      } catch (err) {
        console.error('Profile update error:', err);
        setError('Could not update profile details.');
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [user, syncBackendUser]
  );

  const value: AuthContextValue = {
    user,
    profile,
    authReady,
    isLoading,
    error,
    clearError,
    loginWithGoogle,
    loginWithApple,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
    logout,
    updateProfileData,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
