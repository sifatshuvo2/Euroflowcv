import React, { useEffect, useState } from 'react';
import { Lock, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import {
  AuthUser,
  isSupabaseConfigured,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../../services/supabaseAuth';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'signin' | 'signup';
  gateReason?: string | null;
  onClose: () => void;
  onAuthenticated: (user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'signup',
  gateReason,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');
  const [showGoogleQuickForm, setShowGoogleQuickForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const supabaseActive = isSupabaseConfigured();

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setError(null);
    setShowGoogleQuickForm(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, initialMode, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user =
        mode === 'signup'
          ? await signUpWithEmail({ email, password, fullName })
          : await signInWithEmail({ email, password });
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    setError(null);
    if (supabaseActive) {
      setLoading(true);
      try {
        await signInWithGoogle();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Google sign-in failed.');
        setLoading(false);
      }
      return;
    }
    setShowGoogleQuickForm(true);
  };

  const handleGoogleLocalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const chosenEmail = googleEmail.trim() || 'candidate@gmail.com';
      const inferredName = chosenEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      const user = await signInWithGoogle({
        email: chosenEmail,
        fullName: fullName.trim() || inferredName,
      });
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#141B24]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#DCE2E8] bg-white shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#1E3A5F] text-white flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-[#25B9C5]" />
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-base font-bold text-[#1E3A5F]"
              >
                {mode === 'signup' ? 'Create Your Free Account' : 'Sign In to EuroFlow CV'}
              </h2>
              <p className="text-[11px] text-[#64748B]">
                {supabaseActive ? 'Connected to Supabase Auth' : 'Instant Account & Multi-CV Workspace'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F4F6F8] hover:text-[#141B24] cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Guest Gate Explanation Banner (Modified #3) */}
          {gateReason && (
            <div className="rounded-xl border border-[#D4DAA8] bg-[#E8EBCB]/80 px-4 py-3 text-xs text-[#2B4C3F] leading-relaxed">
              <div className="font-bold flex items-center gap-1.5 mb-0.5">
                <ShieldCheck className="w-4 h-4 text-[#0F5C6E] shrink-0" />
                Account Required to {gateReason}
              </div>
              <p>
                Your in-progress CV draft is safely preserved. Sign in or create a free account below to immediately complete your {gateReason.toLowerCase()}.
              </p>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F6F8]">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setShowGoogleQuickForm(false);
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#1E3A5F] text-white shadow-xs'
                  : 'text-[#4A5568] hover:text-[#1E3A5F]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setShowGoogleQuickForm(false);
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-[#1E3A5F] text-white shadow-xs'
                  : 'text-[#4A5568] hover:text-[#1E3A5F]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          </div>

          {/* #2 Continue with Google */}
          {!showGoogleQuickForm ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleClick}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#141B24] hover:bg-[#F4F6F8] hover:border-[#0F5C6E] transition-colors cursor-pointer disabled:opacity-50"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          ) : (
            <form
              onSubmit={handleGoogleLocalSubmit}
              className="rounded-xl border border-[#25B9C5]/45 bg-[#E6F7F8]/50 p-3.5 space-y-2.5"
            >
              <div className="text-xs font-bold text-[#1E3A5F]">
                Continue with Google Account
              </div>
              <input
                type="email"
                required
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="your.name@gmail.com"
                className="w-full rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-xs text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 rounded-lg bg-[#1E3A5F] px-3 py-2 text-xs font-bold text-white hover:bg-[#0F5C6E] cursor-pointer"
                >
                  Continue with this Google Email
                </button>
                <button
                  type="button"
                  onClick={() => setShowGoogleQuickForm(false)}
                  className="rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-xs font-semibold text-[#4A5568] hover:bg-[#F4F6F8] cursor-pointer"
                >
                  Back
                </button>
              </div>
            </form>
          )}

          <div className="flex items-center gap-3 text-[11px] text-[#94A3B8]">
            <div className="h-px flex-1 bg-[#E2E8F0]" />
            <span>or use email &amp; password</span>
            <div className="h-px flex-1 bg-[#E2E8F0]" />
          </div>

          {/* #1 Email + Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-semibold text-[#4A5568] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Clara Lindholm"
                  className="w-full rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-sm text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#4A5568] mb-1"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-sm text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-[#4A5568] mb-1"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-lg border border-[#DCE2E8] bg-white px-3 py-2 text-sm text-[#141B24] focus:border-[#25B9C5] focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#F5A000] px-4 py-2.5 text-sm font-bold text-[#141B24] hover:bg-[#DC8F00] transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : mode === 'signup'
                ? 'Create Account & Continue'
                : 'Sign In & Continue'}
            </button>
          </form>

          <p className="text-[11px] text-[#64748B] text-center leading-relaxed">
            Guest editing is always free. Signing in unlocks cloud/account Multi-CV saving, PDF print export, and JSON backup downloads.
          </p>
        </div>
      </div>
    </div>
  );
};
