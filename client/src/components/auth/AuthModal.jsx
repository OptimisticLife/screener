import React, { useEffect, useRef, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Eye, EyeOff, ShieldCheck, Upload, X } from 'lucide-react';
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

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    authConfig,
    login,
    register,
    verifyEmail,
    resendCode,
    googleLogin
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
  const googleBtnRef = useRef(null);

  useEffect(() => {
    if (!authModalOpen) {
      setError('');
      setInfo('');
      setCode('');
      setSubmitting(false);
    }
  }, [authModalOpen]);

  // Load Google Identity Services button when configured
  useEffect(() => {
    if (!authModalOpen || mode === 'verify' || !authConfig?.googleClientId) return;

    let cancelled = false;
    const renderBtn = () => {
      if (cancelled || !window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: authConfig.googleClientId,
        callback: async (resp) => {
          if (!resp?.credential) return;
          setError('');
          setSubmitting(true);
          try {
            await googleLogin(resp.credential);
          } catch (e) {
            setError(e.message);
          } finally {
            setSubmitting(false);
          }
        }
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        width: 320
      });
    };

    if (window.google?.accounts?.id) {
      renderBtn();
    } else {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = renderBtn;
      document.head.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [authModalOpen, mode, authConfig?.googleClientId, googleLogin]);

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
      ? 'Create Account'
      : 'Welcome Back';

  const subtitle =
    mode === 'verify'
      ? `Enter the 6-digit code sent to ${email}`
      : mode === 'register'
      ? 'Create your BreezyTrade workspace'
      : 'Sign in to access your Watchlist';

  return (
    <DialogPrimitive.Root open={authModalOpen} onOpenChange={setAuthModalOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgba(24,17,16,0.42)] backdrop-blur-[3px]" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-24px)] max-w-[410px] md:max-w-[780px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[26px] border border-[rgba(24,17,16,0.08)] bg-surface shadow-[0_24px_64px_rgba(24,17,16,0.18)] outline-none max-h-[92vh] overflow-y-auto"
        >
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Desktop Left Editorial Panel (Reference 1) */}
            <div className="hidden md:flex md:col-span-5 flex-col justify-between bg-gradient-to-br from-[#181110] via-[#271a17] to-[#4a251a] p-7 text-[#faf6f0]">
              <div className="flex items-center gap-2.5">
                <BrandLogo size={22} className="text-[#e8a89e]" />
                <span className="text-[16px] font-normal tracking-tight">BreezyTrade</span>
              </div>

              <div className="space-y-4">
                <h2 className="text-[22px] font-light leading-snug tracking-[-0.02em]">
                  Track conviction. Trade with clarity.
                </h2>
                <p className="text-[12.5px] leading-relaxed text-[#faf6f0]/70">
                  Your watchlist, technical signals, and personal research notes — encrypted and synced across sessions.
                </p>

                <div className="rounded-2xl border border-white/12 bg-white/[0.07] px-4 py-3 text-[12px] italic leading-relaxed text-[#faf6f0]/85">
                  &ldquo;The stock market is a device for transferring money from the impatient to the patient.&rdquo;
                  <div className="mt-1 not-italic text-[11px] text-[#e8a89e]">— Warren Buffett</div>
                </div>
              </div>
            </div>

            {/* Mobile Curved Top Header (Reference 2) */}
            <div className="md:hidden relative bg-gradient-to-br from-[#8f4a32] via-[#6e3522] to-[#1f1614] px-6 pt-6 pb-8 text-[#faf6f0]">
              <DialogPrimitive.Close
                aria-label="Close"
                className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/12 text-[#faf6f0] hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
              <div className="flex items-center justify-center gap-2">
                <BrandLogo size={20} className="text-[#faf6f0]" />
                <span className="text-[13px] tracking-wide uppercase opacity-85">BreezyTrade</span>
              </div>
              <div className="mt-2 text-center text-[22px] font-light tracking-[-0.02em]">
                {heading}
              </div>
            </div>

            {/* Right Form Panel */}
            <div className="relative md:col-span-7 bg-surface px-6 py-6 sm:px-8 sm:py-7 -mt-4 rounded-t-[24px] md:mt-0 md:rounded-none">
              <DialogPrimitive.Close
                aria-label="Close"
                className="hidden md:inline-flex absolute right-5 top-5 h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:bg-subtle hover:text-ink transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>

              <div className="hidden md:block mb-5 text-center">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent mb-2">
                  <BrandLogo size={20} />
                </div>
                <DialogPrimitive.Title className="text-[20px] font-normal text-ink">
                  {heading}
                </DialogPrimitive.Title>
                <p className="mt-0.5 text-[12.5px] text-ink-secondary">{subtitle}</p>
              </div>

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
                  {authConfig?.googleClientId && (
                    <>
                      <div ref={googleBtnRef} className="flex justify-center" />
                      <div className="relative flex items-center justify-center py-1">
                        <span className="h-px w-full bg-[rgba(24,17,16,0.08)]" />
                        <span className="bg-surface px-3 text-[11px] text-ink-muted">or</span>
                        <span className="h-px w-full bg-[rgba(24,17,16,0.08)]" />
                      </div>
                    </>
                  )}

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (Google or Outlook)"
                    autoComplete="email"
                    className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60 focus:bg-surface transition-colors"
                  />

                  <div className="flex items-center gap-2">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      autoComplete="current-password"
                      className="flex-1 min-w-0 h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60 focus:bg-surface transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 text-ink-secondary hover:text-ink cursor-pointer"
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

                  <p className="pt-2 text-center text-[12.5px] text-ink-secondary">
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
                  {authConfig?.googleClientId && (
                    <>
                      <div ref={googleBtnRef} className="flex justify-center" />
                      <div className="relative flex items-center justify-center py-0.5">
                        <span className="h-px w-full bg-[rgba(24,17,16,0.08)]" />
                        <span className="bg-surface px-3 text-[11px] text-ink-muted">or</span>
                        <span className="h-px w-full bg-[rgba(24,17,16,0.08)]" />
                      </div>
                    </>
                  )}

                  {/* Sleek Avatar Picker */}
                  <div className="flex items-center gap-3 rounded-2xl bg-[#f6f3ee]/70 px-3.5 py-2.5 border border-[rgba(24,17,16,0.06)]">
                    {avatar ? (
                      <div className="relative">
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
                    className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60 focus:bg-surface transition-colors"
                  />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (Google or Outlook only)"
                    autoComplete="email"
                    className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60 focus:bg-surface transition-colors"
                  />

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password (min 8, no name)"
                      autoComplete="new-password"
                      className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60 focus:bg-surface transition-colors"
                    />
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      autoComplete="new-password"
                      className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] font-normal text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent/60 focus:bg-surface transition-colors"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-1 w-full h-11 rounded-full bg-accent text-white text-[13.5px] font-normal shadow-[0_6px_18px_rgba(143,74,50,0.22)] hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Sending verification code...' : 'Create Account'}
                  </button>

                  <p className="pt-1.5 text-center text-[12.5px] text-ink-secondary">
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
                  <p className="text-[13px] text-ink-secondary text-center md:text-left">
                    Enter the 6-digit verification code sent to <span className="text-ink">{email}</span>.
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
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
