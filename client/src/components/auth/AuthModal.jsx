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

const INPUT_CLS =
  'w-full h-12 rounded-xl border border-[rgba(24,17,16,0.10)] bg-surface px-4 text-[14px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/10 transition-colors';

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
      ? 'Check your email'
      : mode === 'register'
      ? 'Create your account'
      : 'Welcome back';

  return (
    <DialogPrimitive.Root open={authModalOpen} onOpenChange={setAuthModalOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-canvas" />
        <DialogPrimitive.Content className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-canvas px-4 py-8 overflow-y-auto outline-none">
          <DialogPrimitive.Close
            aria-label="Close"
            className="fixed right-5 top-5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(24,17,16,0.08)] bg-surface text-ink-secondary hover:text-ink transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>

          <div className="w-full max-w-[440px] rounded-[28px] border border-[rgba(24,17,16,0.08)] bg-surface p-8 sm:p-11 shadow-[0_12px_40px_rgba(24,17,16,0.05)]">
            {/* Centered Brand Icon / Avatar Tile */}
            <div className="flex flex-col items-center text-center">
              {mode === 'register' ? (
                <label className="group relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[rgba(24,17,16,0.08)] bg-[#F7F5F0] cursor-pointer hover:border-accent/40 transition-colors">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt="Avatar preview"
                      className="h-full w-full rounded-2xl object-cover"
                    />
                  ) : (
                    <span className="text-[15px] font-normal text-accent">
                      {displayName ? getInitials(displayName) : <BrandLogo size={24} className="text-accent" />}
                    </span>
                  )}
                  <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-[rgba(24,17,16,0.10)] bg-surface text-ink-secondary shadow-xs group-hover:text-accent">
                    <Upload className="h-3 w-3" />
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[rgba(24,17,16,0.08)] bg-[#F7F5F0] shadow-2xs">
                  <BrandLogo size={24} className="text-accent" />
                </div>
              )}

              <DialogPrimitive.Title className="mt-6 text-[23px] font-normal leading-tight tracking-[-0.02em] text-ink">
                {heading}
              </DialogPrimitive.Title>

              <p className="mt-2 text-[13.5px] font-normal text-ink-secondary">
                {mode === 'login' && (
                  <>
                    First time here?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError('');
                        setInfo('');
                      }}
                      className="text-ink hover:text-accent underline underline-offset-2 cursor-pointer"
                    >
                      Sign up for free
                    </button>
                  </>
                )}
                {mode === 'register' && (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                        setInfo('');
                      }}
                      className="text-ink hover:text-accent underline underline-offset-2 cursor-pointer"
                    >
                      Sign in
                    </button>
                  </>
                )}
                {mode === 'verify' && (
                  <>
                    Enter the 6-digit code sent to <span className="text-ink">{email}</span>
                  </>
                )}
              </p>
            </div>

            <div className="mt-8">
              {error && (
                <div className="mb-5 rounded-xl border border-[#c44536]/25 bg-[#fdf5f5] px-4 py-3 text-[13px] text-bear">
                  {error}
                </div>
              )}

              {info && (
                <div className="mb-5 rounded-xl border border-[#2e7d5b]/25 bg-[#f4f9f6] px-4 py-3 text-[13px] text-bull">
                  {info}
                </div>
              )}

              {mode === 'login' && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email (Google or Outlook)"
                    autoComplete="email"
                    className={INPUT_CLS}
                  />

                  {/* Password + Eye toggle inside ONE input */}
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Your password"
                      autoComplete="current-password"
                      className={`${INPUT_CLS} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-[#F7F5F0] hover:text-ink transition-colors cursor-pointer"
                    >
                      {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 w-full h-12 rounded-xl bg-accent text-white text-[14px] font-normal hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Signing in...' : 'Sign in'}
                  </button>

                  <div className="relative py-3">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-[rgba(24,17,16,0.07)]" />
                    </div>
                    <div className="relative flex justify-center text-[11.5px] text-ink-muted">
                      <span className="bg-surface px-3">or</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setInfo('');
                    }}
                    className="w-full h-12 rounded-xl border border-[rgba(24,17,16,0.12)] bg-surface text-[14px] font-normal text-ink hover:bg-[#F7F5F0] transition-colors cursor-pointer"
                  >
                    Create a new account
                  </button>
                </form>
              )}

              {mode === 'register' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Display name (min 2 chars)"
                    className={INPUT_CLS}
                  />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your email (Google or Outlook)"
                    autoComplete="email"
                    className={INPUT_CLS}
                  />

                  {/* Password + Eye toggle inside ONE input */}
                  <div className="relative">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min 8 chars)"
                      autoComplete="new-password"
                      className={`${INPUT_CLS} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label={showPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-[#F7F5F0] hover:text-ink transition-colors cursor-pointer"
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
                    className={INPUT_CLS}
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2 w-full h-12 rounded-xl bg-accent text-white text-[14px] font-normal hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Sending verification code...' : 'Continue'}
                  </button>
                </form>
              )}

              {mode === 'verify' && (
                <form onSubmit={handleVerifySubmit} className="space-y-5">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    autoFocus
                    className="ds-num w-full h-13 rounded-xl border border-[rgba(24,17,16,0.12)] bg-[#F7F5F0] text-center text-[22px] tracking-[0.35em] text-ink focus:outline-none focus:border-accent"
                  />

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-12 rounded-xl bg-accent text-white text-[14px] font-normal hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Verifying...' : 'Verify & Complete Sign Up'}
                  </button>

                  <div className="flex items-center justify-between text-[12.5px] pt-1">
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
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
