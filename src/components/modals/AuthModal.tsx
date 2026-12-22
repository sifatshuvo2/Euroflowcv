import React, { useEffect, useState } from 'react';
import { Lock, LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import {
  AuthUser,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../../services/localAuth';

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

  const handleGoogleClick = () => {
    setError(null);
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
      if (user) onAuthenticated(user);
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
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#372516]/50 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[#D8C7B2] bg-[#FAF8F5] shadow-2xl overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D8C7B2] bg-[#F5F2EC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0F4E77] text-white flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-[#FBD271]" />
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-base font-bold text-[#372516]"
              >
                {mode === 'signup' ? (
                  'Create Your Free Account'
                ) : (
                  <>
                    Sign In to <span className="text-[#0F4E77]">C</span>areer
                    <span className="text-[#5F7F4E]">C</span>anvas
                  </>
                )}
              </h2>
              <p className="text-[11px] text-[#6B5544]">
                Local Account &amp; Multi-Resume Workspace
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile rounded-xl p-1.5 border-[#D8C7B2] bg-[#FAF8F5] text-[#6B5544] hover:bg-[#EDE7DC] hover:text-[#372516] cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Guest Gate Explanation Banner */}
          {gateReason && (
            <div className="ef-subplate-mint rounded-xl px-4 py-3 text-xs text-[#372516] leading-relaxed">
              <div className="font-bold flex items-center gap-1.5 mb-0.5">
                <ShieldCheck className="w-4 h-4 text-[#0F4E77] shrink-0" />
                Account Required to {gateReason}
              </div>
              <p>
                Your in-progress CV draft is safely preserved. Sign in or create a free account below to immediately complete your {gateReason.toLowerCase()}.
              </p>
            </div>
          )}

          {/* Mode Tabs inside Rounded Sub-Plate */}
          <div className="ef-subplate-gray grid grid-cols-2 gap-1.5 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setShowGoogleQuickForm(false);
                setError(null);
              }}
              className={`btn-tactile inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[#FBD271] border-[#C99B3B] text-[#372516]'
                  : 'bg-[#FAF8F5] border-transparent text-[#6B5544] hover:text-[#372516]'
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
              className={`btn-tactile inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-[#FBD271] border-[#C99B3B] text-[#372516]'
                  : 'bg-[#FAF8F5] border-transparent text-[#6B5544] hover:text-[#372516]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          </div>

          {/* Continue with Google (Local Quick Profile) */}
          {!showGoogleQuickForm ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleClick}
              className="btn-tactile w-full inline-flex items-center justify-center gap-2.5 rounded-xl border-[#D8C7B2] bg-white px-4 py-2.5 text-sm font-semibold text-[#372516] hover:bg-[#F5F2EC] hover:border-[#0F4E77] transition-colors cursor-pointer disabled:opacity-50"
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
              <span>Continue with Google Email</span>
            </button>
          ) : (
            <form
              onSubmit={handleGoogleLocalSubmit}
              className="ef-subplate-honey rounded-xl p-3.5 space-y-2.5"
            >
              <div className="text-xs font-bold text-[#372516]">
                Continue with Google Email
              </div>
              <input
                type="email"
                required
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="your.name@gmail.com"
                className="w-full rounded-lg border border-[#D8C7B2] bg-white px-3 py-2 text-xs text-[#372516] focus:border-[#0F4E77] focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-tactile flex-1 rounded-lg border-[#0A3856] bg-[#0F4E77] px-3 py-2 text-xs font-bold text-white hover:bg-[#0B3C5C] cursor-pointer"
                >
                  Continue with this Email
                </button>
                <button
                  type="button"
                  onClick={() => setShowGoogleQuickForm(false)}
                  className="btn-tactile rounded-lg border-[#D8C7B2] bg-white px-3 py-2 text-xs font-semibold text-[#372516] hover:bg-[#F5F2EC] cursor-pointer"
                >
                  Back
                </button>
              </div>
            </form>
          )}

          <div className="flex items-center gap-3 text-[11px] text-[#6B5544]">
            <div className="h-px flex-1 bg-[#D8C7B2]" />
            <span>or use email &amp; password</span>
            <div className="h-px flex-1 bg-[#D8C7B2]" />
          </div>

          {/* Email + Password Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-semibold text-[#372516] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Shikkat Hossain Shuvo"
                  className="w-full rounded-xl border border-[#D8C7B2] bg-white px-3 py-2 text-sm text-[#372516] focus:border-[#0F4E77] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#372516] mb-1"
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
                className="w-full rounded-xl border border-[#D8C7B2] bg-white px-3 py-2 text-sm text-[#372516] focus:border-[#0F4E77] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-[#372516] mb-1"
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
                className="w-full rounded-xl border border-[#D8C7B2] bg-white px-3 py-2 text-sm text-[#372516] focus:border-[#0F4E77] focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-tactile w-full rounded-xl border-[#C99B3B] bg-[#FBD271] px-4 py-2.5 text-sm font-bold text-[#372516] hover:bg-[#F5C553] transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : mode === 'signup'
                ? 'Create Account & Continue'
                : 'Sign In & Continue'}
            </button>
          </form>

          <p className="text-[11px] text-[#6B5544] text-center leading-relaxed">
            Guest editing is always free. Your saved resumes and drafts stay stored securely in your browser.
          </p>
        </div>
      </div>
    </div>
  );
};
