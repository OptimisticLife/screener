import React, { useEffect, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Eye, EyeOff, Upload, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import BrandLogo from '../common/BrandLogo.jsx';
import { getInitials } from './UserAvatar.jsx';

const ALLOWED_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'outlook.in'
]);

export function readSquareAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid PNG, JPEG, or WebP image.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const target = 256;
        const size = Math.min(img.width, img.height);
        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;

        const canvas = document.createElement('canvas');
        canvas.width = target;
        canvas.height = target;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, sx, sy, size, size, 0, 0, target, target);
        const dataUrl = canvas.toDataURL('image/webp', 0.85);
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Could not read image file.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

const INPUT_PILL_CLS =
  'w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/90 px-4 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60 focus:bg-surface transition-colors';

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    login,
    register,
    verifyEmail,
    resendCode
  } = useAuth();

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'verify'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState(null);
  const [code, setCode] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authModalOpen) {
      setError('');
      setInfo('');
      setCode('');
      setSubmitting(false);
    }
  }, [authModalOpen]);

  const validateEmailDomain = (val) => {
    const clean = val.trim().toLowerCase();
    const match = clean.match(/^[^\s@]+@([^\s@]+\.[^\s@]+)$/);
    if (!match) return 'Enter a valid email address.';
    if (!ALLOWED_DOMAINS.has(match[1])) {
      return 'Only Google (@gmail.com) and Outlook (@outlook.com, @hotmail.com, @live.com) emails are supported.';
    }
    return '';
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await readSquareAvatarFile(file);
      setAvatar(dataUrl);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const emailErr = validateEmailDomain(email);
    if (emailErr) return setError(emailErr);
    if (!password) return setError('Password is required.');

    setSubmitting(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const cleanName = displayName.trim();
    if (cleanName.length < 2) return setError('Display name must be at least 2 characters.');

    const emailErr = validateEmailDomain(email);
    if (emailErr) return setError(emailErr);

    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password.toLowerCase().includes(cleanName.toLowerCase())) {
      return setError('Password cannot contain your display name.');
    }
    if (password !== confirmPassword) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      const res = await register({
        email: email.trim().toLowerCase(),
        displayName: cleanName,
        password,
        confirmPassword,
        avatar
      });
      setInfo(res.message);
      setMode('verify');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code.trim())) {
      return setError('Enter the 6-digit verification code.');
    }
    setSubmitting(true);
    try {
      await verifyEmail(email.trim().toLowerCase(), code.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    try {
      const res = await resendCode(email.trim().toLowerCase(), 'register');
      setInfo(res.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const heading =
    mode === 'verify'
      ? 'Verify Email'
      : mode === 'register'
      ? 'Create an account'
      : 'Welcome Back';

  const subtitle =
    mode === 'verify'
      ? `Enter the 6-digit code sent to ${email}`
      : mode === 'register'
      ? 'Join BreezyTrade to build your personal watchlist'
      : 'Sign in to access your BreezyTrade workspace';

  return (
    <DialogPrimitive.Root open={authModalOpen} onOpenChange={setAuthModalOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgba(24,17,16,0.44)] backdrop-blur-[3px]" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-28px)] max-w-[410px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] border border-[rgba(24,17,16,0.08)] bg-surface shadow-[0_24px_64px_rgba(24,17,16,0.20)] outline-none max-h-[92vh] overflow-y-auto"
        >
          {/* Top Logo-Patterned Terracotta Header (Mobile + Desktop) */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#b45d42] via-[#8f4a32] to-[#5e2d1d] px-6 pt-7 pb-11 text-[#faf6f0]">
            {/* Repeating BreezyTrade Logo Pattern */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.11]"
            >
              <defs>
                <pattern
                  id="breezy-logo-pattern"
                  width="54"
                  height="54"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(-14)"
                >
                  <path
                    d="M11 27C16 17 25.4 10.4 39.4 9C37.8 18.4 32.2 25.2 22.2 27H11Z"
                    fill="#faf6f0"
                  />
                  <path
                    d="M10 35C16.6 30.6 23.8 29.6 34 30.4C30.2 36.2 23.4 39.2 13.4 39L10 35Z"
                    fill="#faf6f0"
                    opacity="0.55"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#breezy-logo-pattern)" />
            </svg>

            {/* Decorative Organic Brand Wing Accents */}
            <div className="pointer-events-none absolute -left-10 -bottom-8 h-36 w-36 rounded-full bg-[#e3b764]/30 blur-[1px]" />
            <div className="pointer-events-none absolute -right-8 -bottom-10 h-32 w-32 rounded-full bg-[#5ab089]/25 blur-[1px]" />

            <DialogPrimitive.Close
              aria-label="Close"
              className="absolute right-4 top-4 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-[#faf6f0] hover:bg-white/25 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>

            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/12 px-3 py-1 backdrop-blur-[2px]">
                <BrandLogo size={16} className="text-[#faf6f0]" />
                <span className="text-[11.5px] font-normal tracking-wide text-[#faf6f0]">
                  BreezyTrade
                </span>
              </div>

              <DialogPrimitive.Title className="mt-3.5 text-[24px] font-normal leading-tight tracking-[-0.02em] text-[#faf6f0]">
                {heading}
              </DialogPrimitive.Title>
              <p className="mt-1 text-[12px] font-normal text-[#faf6f0]/80">
                {subtitle}
              </p>
            </div>
          </div>

          {/* Overlapping Rounded Form Sheet */}
          <div className="relative z-10 -mt-5 rounded-t-[26px] bg-surface px-6 pt-6 pb-6 sm:px-7">
            {error && (
              <div className="mb-3.5 rounded-2xl border border-[#c44536]/25 bg-[#fdf5f5] px-3.5 py-2.5 text-[12.5px] text-bear">
                {error}
              </div>
            )}

            {info && (
              <div className="mb-3.5 rounded-2xl border border-[#2e7d5b]/25 bg-[#f4f9f6] px-3.5 py-2.5 text-[12.5px] text-bull">
                {info}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-3">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (Google or Outlook)"
                  autoComplete="email"
                  className={INPUT_PILL_CLS}
                />

                {/* Password + Eye toggle inside ONE pill */}
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    autoComplete="current-password"
                    className={`${INPUT_PILL_CLS} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:bg-[rgba(24,17,16,0.06)] hover:text-ink transition-colors cursor-pointer"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 w-full h-11 rounded-full bg-accent text-white text-[13.5px] font-normal shadow-[0_6px_18px_rgba(143,74,50,0.22)] hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>

                <p className="pt-1 text-center text-[11.5px] italic text-ink-muted">
                  &ldquo;Patience and discipline beat market noise.&rdquo;
                </p>

                <p className="pt-1 text-center text-[12.5px] text-ink-secondary">
                  New here?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setInfo('');
                    }}
                    className="text-ink underline underline-offset-2 hover:text-accent cursor-pointer"
                  >
                    Create an account
                  </button>
                </p>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                {/* Sleek Avatar Picker */}
                <div className="flex items-center gap-3 rounded-2xl bg-[#f6f3ee]/80 px-3.5 py-2.5 border border-[rgba(24,17,16,0.06)]">
                  {avatar ? (
                    <div className="relative shrink-0">
                      <img
                        src={avatar}
                        alt="Avatar preview"
                        className="h-11 w-11 rounded-full object-cover border border-[rgba(24,17,16,0.10)]"
                      />
                      <button
                        type="button"
                        onClick={() => setAvatar(null)}
                        className="absolute -right-1 -top-1 h-4.5 w-4.5 rounded-full bg-surface border border-[rgba(24,17,16,0.12)] flex items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
                        aria-label="Remove image"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="h-11 w-11 rounded-full bg-accent-soft text-accent border border-[rgba(143,74,50,0.18)] flex items-center justify-center text-[13px] font-normal shrink-0">
                      {getInitials(displayName || email)}
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <label className="inline-flex items-center gap-1.5 text-[12px] text-ink hover:text-accent cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-ink-secondary" />
                      <span>Upload profile photo</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                    </label>
                    <div className="text-[11px] text-ink-muted truncate">
                      Auto-fitted · uses initials if skipped
                    </div>
                  </div>
                </div>

                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Display Name (min 2 chars)"
                  className={INPUT_PILL_CLS}
                />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (Google or Outlook only)"
                  autoComplete="email"
                  className={INPUT_PILL_CLS}
                />

                {/* Password + Eye toggle inside ONE pill */}
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 8, no name)"
                    autoComplete="new-password"
                    className={`${INPUT_PILL_CLS} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:bg-[rgba(24,17,16,0.06)] hover:text-ink transition-colors cursor-pointer"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <input
                  type={showPwd ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  className={INPUT_PILL_CLS}
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 w-full h-11 rounded-full bg-accent text-white text-[13.5px] font-normal shadow-[0_6px_18px_rgba(143,74,50,0.22)] hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Sending verification code...' : 'Create Account'}
                </button>

                <p className="pt-1 text-center text-[11.5px] text-ink-muted">
                  Track conviction. Trade with clarity.
                </p>

                <p className="pt-0.5 text-center text-[12.5px] text-ink-secondary">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setInfo('');
                    }}
                    className="text-ink underline underline-offset-2 hover:text-accent cursor-pointer"
                  >
                    Sign in
                  </button>
                </p>
              </form>
            )}

            {mode === 'verify' && (
              <form onSubmit={handleVerifySubmit} className="space-y-4">
                <p className="text-[13px] text-ink-secondary text-center">
                  Enter the 6-digit verification code sent to{' '}
                  <span className="text-ink">{email}</span>.
                </p>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  autoFocus
                  className="ds-num w-full h-12 rounded-2xl border border-[rgba(24,17,16,0.12)] bg-[#f6f3ee]/85 text-center text-[22px] tracking-[0.35em] text-ink focus:outline-none focus:border-accent"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-full bg-accent text-white text-[13.5px] font-normal shadow-[0_6px_18px_rgba(143,74,50,0.22)] hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? 'Verifying...' : 'Verify & Complete Sign Up'}
                </button>

                <div className="flex items-center justify-between text-[12px]">
                  <button
                    type="button"
                    onClick={() => setMode('register')}
                    className="text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={handleResend}
                    className="text-accent hover:underline cursor-pointer"
                  >
                    Resend code
                  </button>
                </div>
              </form>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
