import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NeedleLogo } from '../design/Logo';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

const USERNAME_REGEX = /^[a-z0-9_-]{3,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthPage: React.FC = () => {
  const {
    user,
    loading,
    supabaseConfigured,
    isPasswordRecovery,
    clearPasswordRecovery,
    signIn,
    signUp,
    requestPasswordReset,
    updatePassword,
  } = useAuth();

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialMode = (): AuthMode => {
    const modeParam = searchParams.get('mode');
    if (modeParam === 'register') return 'register';
    if (modeParam === 'forgot') return 'forgot';
    if (modeParam === 'reset' || isPasswordRecovery) return 'reset';
    if (typeof window !== 'undefined' && window.location.hash.includes('type=recovery')) {
      return 'reset';
    }
    return 'login';
  };

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isPasswordRecovery) {
      setMode('reset');
    }
  }, [isPasswordRecovery]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setSuccessMessage(null);
    if (nextMode !== 'reset') {
      clearPasswordRecovery();
    }
    setSearchParams(nextMode === 'login' ? {} : { mode: nextMode }, { replace: true });
  };

  if (!loading && user && mode !== 'reset') {
    return <Navigate to="/profile" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!supabaseConfigured) {
      setError(
        'Supabase authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your client environment.'
      );
      return;
    }

    if (mode === 'login') {
      if (!EMAIL_REGEX.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      if (!password) {
        setError('Please enter your password.');
        return;
      }

      setSubmitting(true);
      try {
        await signIn(email, password);
        navigate('/profile', { replace: true });
      } catch (err: any) {
        setError(err?.message || 'Sign in failed.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register') {
      const normalizedUsername = username.trim().toLowerCase();
      if (!USERNAME_REGEX.test(normalizedUsername)) {
        setError(
          'Username must be 3-30 characters using lowercase letters, numbers, underscores, or hyphens.'
        );
        return;
      }
      if (!displayName.trim()) {
        setError('Display name is required.');
        return;
      }
      if (!EMAIL_REGEX.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setSubmitting(true);
      try {
        const result = await signUp(email, password, normalizedUsername, displayName);
        if (result.needsEmailVerification) {
          setSuccessMessage(
            `Verification link sent to ${email.trim()}. Confirm your email address to activate your Needle account.`
          );
          setPassword('');
          setConfirmPassword('');
        } else {
          navigate('/profile', { replace: true });
        }
      } catch (err: any) {
        setError(err?.message || 'Registration failed.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'forgot') {
      if (!EMAIL_REGEX.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }

      setSubmitting(true);
      try {
        await requestPasswordReset(email);
        setSuccessMessage(
          `If an account exists for ${email.trim()}, a password reset link has been sent.`
        );
      } catch (err: any) {
        setError(err?.message || 'Unable to send reset link.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'reset') {
      if (password.length < 8) {
        setError('New password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setSubmitting(true);
      try {
        await updatePassword(password);
        setSuccessMessage('Password updated successfully. Redirecting to your account...');
        setPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          navigate('/profile', { replace: true });
        }, 1200);
      } catch (err: any) {
        setError(err?.message || 'Unable to reset password. Your recovery link may have expired.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] text-[#F5F1EA] flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="max-w-md w-full mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Link to="/" className="inline-block">
            <NeedleLogo size="md" showSubtitle={true} />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Catalog</span>
          </Link>
        </div>

        <div className="bg-[#1C1C1C] border border-[#2C2C2C] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Editorial Heading */}
          <div className="space-y-1.5">
            <span className="inline-block font-mono text-[11px] uppercase tracking-[0.2em] text-[#F28C45]">
              {mode === 'login' && 'Listener & Artist Access'}
              {mode === 'register' && 'Join Needle'}
              {mode === 'forgot' && 'Account Recovery'}
              {mode === 'reset' && 'Set New Password'}
            </span>
            <h1 className="font-serif text-3xl font-semibold text-[#F5F1EA] tracking-tight">
              {mode === 'login' && 'Sign in to your crate'}
              {mode === 'register' && 'Create your Needle account'}
              {mode === 'forgot' && 'Reset your password'}
              {mode === 'reset' && 'Choose a new password'}
            </h1>
            <p className="text-xs text-[#A5A5A5] leading-relaxed">
              {mode === 'login' &&
                'Stream lossless releases, curate your public shelf, or manage your artist catalog.'}
              {mode === 'register' &&
                'Start as a listener and activate an independent artist studio anytime.'}
              {mode === 'forgot' &&
                'Enter the email linked to your account and we will send a recovery link.'}
              {mode === 'reset' &&
                'Enter a new password of at least 8 characters to regain access.'}
            </p>
          </div>

          {/* Primary Tabs (Login / Register) */}
          {(mode === 'login' || mode === 'register') && (
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#141414] border border-[#262626] rounded-xl">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                  mode === 'login'
                    ? 'bg-[#252525] text-[#F5F1EA] border border-[#363636]'
                    : 'text-[#A5A5A5] hover:text-[#F5F1EA]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                  mode === 'register'
                    ? 'bg-[#252525] text-[#F5F1EA] border border-[#363636]'
                    : 'text-[#A5A5A5] hover:text-[#F5F1EA]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Unconfigured Supabase Warning */}
          {!supabaseConfigured && (
            <div className="rounded-xl bg-[#241B14] border border-[#F28C45]/40 p-4 flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-[#F28C45] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-medium text-[#F5F1EA]">Supabase Authentication Not Configured</p>
                <p className="text-[#D0CBC3] leading-relaxed">
                  Real authentication requires <code className="font-mono text-[#F28C45]">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono text-[#F28C45]">VITE_SUPABASE_ANON_KEY</code>. Browse the catalog freely, or configure Supabase to enable accounts.
                </p>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-950/40 border border-red-500/40 px-4 py-3 flex flex-col gap-1.5 text-xs text-red-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {error.toLowerCase().includes('rate limit') && (
                <div className="mt-1 pt-1.5 border-t border-red-900/40 text-[11px] text-[#A5A5A5] leading-relaxed">
                  Tip: Supabase free-tier SMTP limits confirmation emails to 3 per hour. In Supabase Dashboard under Authentication &rarr; Providers &rarr; Email, turn off &ldquo;Confirm email&rdquo; to allow instant account activation without email rate limits.
                </div>
              )}
            </div>
          )}

          {/* Success / Verification Banner */}
          {successMessage && (
            <div
              role="status"
              className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 px-4 py-3 flex items-start gap-2.5 text-xs text-emerald-200"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-username"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="auth-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase())}
                      placeholder="velvet_listener"
                      className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg pl-9 pr-3 py-2.5 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none transition-colors"
                    />
                  </div>
                  <p className="text-[10px] font-mono text-[#6B6B6B]">
                    3-30 chars: a-z, 0-9, _, -
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="auth-display-name"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    Display Name
                  </label>
                  <input
                    id="auth-display-name"
                    type="text"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Mina Sato"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg px-3 py-2.5 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-email"
                  className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@needle.fm"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg pl-9 pr-3 py-2.5 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'reset') && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                  >
                    {mode === 'reset' ? 'New Password' : 'Password'}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-[11px] font-mono text-[#F28C45] hover:text-[#FF9E5C] transition-colors"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? 'Enter password' : 'Minimum 8 characters'}
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg pl-9 pr-10 py-2.5 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6B6B] hover:text-[#F5F1EA]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {(mode === 'register' || mode === 'reset') && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-[11px] font-mono uppercase tracking-wider text-[#A5A5A5]"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6B6B6B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full bg-[#141414] border border-[#2C2C2C] focus:border-[#F28C45] rounded-lg pl-9 pr-3 py-2.5 text-sm text-[#F5F1EA] placeholder-[#555555] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !supabaseConfigured}
              className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#F28C45] hover:bg-[#E07B34] disabled:opacity-50 disabled:cursor-not-allowed text-[#111111] font-semibold text-sm transition-colors"
            >
              <span>
                {submitting
                  ? 'Processing...'
                  : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                  ? 'Create Account'
                  : mode === 'forgot'
                  ? 'Send Reset Link'
                  : 'Update Password'}
              </span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {/* Footer mode links */}
          {(mode === 'forgot' || mode === 'reset') && (
            <div className="pt-4 border-t border-[#262626] flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-mono text-[#A5A5A5] hover:text-[#F5F1EA] transition-colors"
              >
                Return to Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-mono text-[#F28C45] hover:text-[#FF9E5C] transition-colors"
              >
                Need an account?
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-[11px] font-mono text-[#6B6B6B] mt-8">
        Needle Independent Music Platform · Direct-to-Artist Accounts
      </p>
    </div>
  );
};

export default AuthPage;
