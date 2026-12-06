import { useState } from 'react';
import { ArrowLeft, Check, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 mr-3" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="w-4 h-4 mr-3 fill-current" viewBox="0 0 170 170">
      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.04-7.6-7.85-11.75-14.44-6.02-9.61-10.87-20.2-14.54-31.79-3.67-11.59-5.51-22.38-5.51-32.38 0-14.42 3.63-26.17 10.89-35.25 7.26-9.08 16.32-13.72 27.18-13.93 4.89 0 10.23 1.25 16.03 3.75 5.8 2.5 9.77 3.86 11.91 4.08 1.74-.22 5.9-1.63 12.49-4.22 6.59-2.6 12.08-3.75 16.48-3.48 12.27.65 22.08 5.43 29.43 14.34-10.86 6.53-16.19 15.54-16 27.05.22 9.13 3.69 16.74 10.42 22.82 6.74 6.08 14.67 9.56 23.8 10.43-2.17 6.3-4.57 12.39-7.21 18.27zm-39.79-105.8c0-7.17 2.61-13.8 7.82-19.89 5.21-6.09 11.59-10.05 19.14-11.89.22 1.3.33 2.5.33 3.59 0 7.07-2.66 13.79-7.99 20.16-5.33 6.37-11.85 10.27-19.57 11.71-.22-1.09-.33-2.28-.33-3.58z" />
    </svg>
  );
}

export function LoginPage({ returnTo }: { returnTo?: string }) {
  const { navigate } = useStore();
  const {
    user,
    isLoading,
    error,
    clearError,
    loginWithGoogle,
    loginWithApple,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localMessage, setLocalMessage] = useState<string | null>(null);

  const handleSuccessfulAuth = () => {
    if (returnTo) {
      if (returnTo === 'checkout') navigate({ page: 'checkout' });
      else if (returnTo === 'bag') navigate({ page: 'bag' });
      else if (returnTo === 'wishlist') navigate({ page: 'wishlist' });
      else navigate({ page: 'account' });
    } else {
      navigate({ page: 'account' });
    }
  };

  const handleGoogle = async () => {
    try {
      clearError();
      setLocalMessage(null);
      await loginWithGoogle();
      handleSuccessfulAuth();
    } catch {
      // error handled in context
    }
  };

  const handleApple = async () => {
    try {
      clearError();
      setLocalMessage(null);
      await loginWithApple();
      handleSuccessfulAuth();
    } catch {
      // error handled in context
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setLocalMessage(null);

    try {
      if (mode === 'signin') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(name, email, password);
      }
      handleSuccessfulAuth();
    } catch {
      // error handled in context
    }
  };

  // If already logged in, show quick proceed
  if (user) {
    return (
      <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex items-center justify-center p-6">
        <div className="max-w-md w-full border border-light-outline-variant dark:border-dark-outline-variant p-8 text-center space-y-6">
          <div className="w-12 h-12 mx-auto rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary flex items-center justify-center font-display font-semibold text-lg">
            {user.displayName ? user.displayName[0].toUpperCase() : 'M'}
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold">Welcome, {user.displayName || 'Client'}</h2>
            <p className="font-body text-xs text-light-outline dark:text-dark-outline">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'account' })}
            className="w-full border border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary py-3 font-body text-xs font-medium tracking-[0.04em] uppercase"
          >
            Go to Your Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface flex flex-col justify-between">
      {/* Top minimal header */}
      <header className="border-b border-light-outline-variant dark:border-dark-outline-variant px-6 sm:px-12 py-5 grid grid-cols-[1fr_auto_1fr] items-center">
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="justify-self-start flex items-center gap-2 font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Return to Boutique</span>
          <span className="sm:hidden">Back</span>
        </button>
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          aria-label="Maison de L'Original Home"
          className="justify-self-center flex items-center justify-center"
        >
          <img
            src="/assets/maison-wordmark.png"
            alt="Maison de L'Original"
            referrerPolicy="no-referrer"
            className="h-[21px] sm:h-[24px] w-auto object-contain select-none dark:invert"
          />
        </button>
        <div className="justify-self-end" />
      </header>

      {/* Main card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="max-w-md w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest p-8 sm:p-10 space-y-8"
        >
          {/* Title & subtitle */}
          <div className="text-center space-y-2">
            <p className="font-body text-[11px] font-semibold tracking-[0.14em] uppercase text-light-outline dark:text-dark-outline">
              Haute Parfumerie · Client Access
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              {mode === 'signin' ? 'Sign In to Your Maison' : 'Create Client Account'}
            </h1>
            <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              Track your reservations, preserve favorite notes in your wishlist, and enjoy bespoke delivery in Dhaka.
            </p>
          </div>

          {/* Social login buttons */}
          <div className="space-y-3">
            <button
              type="button"
              disabled={isLoading}
              onClick={handleGoogle}
              className="w-full flex items-center justify-center border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface py-3 px-4 font-body text-xs font-medium tracking-[-0.01em] hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-all disabled:opacity-50"
            >
              <GoogleIcon /> Continue with Google
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleApple}
              className="w-full flex items-center justify-center border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface py-3 px-4 font-body text-xs font-medium tracking-[-0.01em] hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-all disabled:opacity-50"
            >
              <AppleIcon /> Continue with Apple
            </button>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 border-t border-light-outline-variant dark:border-dark-outline-variant" />
            <span className="shrink-0 whitespace-nowrap font-body text-[11px] tracking-wider uppercase text-light-outline dark:text-dark-outline">
              or with email
            </span>
            <div className="flex-1 border-t border-light-outline-variant dark:border-dark-outline-variant" />
          </div>

          {/* Error banner */}
          {(error || localMessage) && (
            <div className="border border-red-500/30 bg-red-500/10 dark:bg-red-950/20 text-red-700 dark:text-red-400 p-3.5 text-xs font-body leading-relaxed flex items-start justify-between gap-2">
              <span>{error || localMessage}</span>
              <button
                type="button"
                onClick={() => {
                  clearError();
                  setLocalMessage(null);
                }}
                className="text-xs uppercase font-semibold hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="block font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tariq Rahman"
                    className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-10 pr-4 py-2.5 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-10 pr-4 py-2.5 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block font-body text-xs font-medium tracking-wide uppercase text-light-outline dark:text-dark-outline">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={async () => {
                      clearError();
                      setLocalMessage(null);
                      try {
                        await resetPassword(email);
                        if (email.trim().includes('@')) {
                          setLocalMessage(`Password reset link sent to ${email.trim()}.`);
                        }
                      } catch {
                        // error shown from AuthContext
                      }
                    }}
                    className="font-body text-[11px] text-light-outline dark:text-dark-outline hover:underline"
                  >
                    Forgot?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-light-outline dark:text-dark-outline" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface pl-10 pr-4 py-2.5 font-body text-xs focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 border border-light-primary dark:border-dark-primary bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary py-3 font-body text-xs font-medium tracking-[0.04em] uppercase hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isLoading ? 'Authenticating...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {/* Toggle mode */}
          <div className="pt-2 text-center border-t border-light-outline-variant dark:border-dark-outline-variant">
            {mode === 'signin' ? (
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                First time at the Maison?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    clearError();
                    setLocalMessage(null);
                  }}
                  className="font-semibold text-light-on-surface dark:text-dark-on-surface underline hover:opacity-80"
                >
                  Create an account
                </button>
              </p>
            ) : (
              <p className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    clearError();
                    setLocalMessage(null);
                  }}
                  className="font-semibold text-light-on-surface dark:text-dark-on-surface underline hover:opacity-80"
                >
                  Sign in
                </button>
              </p>
            )}
          </div>

          {/* Authenticity Guarantee Note */}
          <div className="flex items-center justify-center gap-2 pt-2 text-light-outline dark:text-dark-outline">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="font-body text-[11px]">100% Original Provenance Guaranteed</span>
          </div>
        </motion.div>
      </main>

      {/* Footer copyright */}
      <footer className="text-center py-6 font-body text-[11px] text-light-outline dark:text-dark-outline border-t border-light-outline-variant dark:border-dark-outline-variant">
        © 2026 Maison de L&apos;Original. All authentic client rights reserved.
      </footer>
    </div>
  );
}
