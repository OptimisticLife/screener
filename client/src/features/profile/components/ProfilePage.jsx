import React, { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, Upload } from 'lucide-react';
import { Card, CardContent } from '../../../components/ui/card.jsx';
import { Button } from '../../../components/ui/button.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useScreener } from '../../../context/ScreenerContext.jsx';
import { UserAvatar } from '../../../components/auth/UserAvatar.jsx';
import { readSquareAvatarFile } from '../../../components/auth/AuthModal.jsx';

const COVER_IMAGES = [
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80'
];

export function ProfilePage() {
  const {
    user,
    setAuthModalOpen,
    updateProfile,
    requestPasswordCode,
    confirmPasswordChange,
    logout
  } = useAuth();
  const { switchTab, bookmarks } = useScreener();

  const [coverUrl] = useState(
    () => COVER_IMAGES[Math.floor(Math.random() * COVER_IMAGES.length)]
  );
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatar, setAvatar] = useState(user?.avatar || null);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdCode, setPwdCode] = useState('');
  const [pwdStep, setPwdStep] = useState('form');
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    setDisplayName(user?.displayName || '');
    setAvatar(user?.avatar || null);
  }, [user]);

  if (!user) {
    return (
      <Card className="max-w-lg mx-auto">
        <CardContent className="py-12 px-6 text-center space-y-4">
          <h2 className="text-[18px] font-normal text-ink">Sign in to manage your profile</h2>
          <p className="text-[13px] text-ink-secondary">
            Manage your display name, profile picture, password, and synced watchlist.
          </p>
          <Button variant="primary" onClick={() => setAuthModalOpen(true)}>
            Sign In / Register
          </Button>
        </CardContent>
      </Card>
    );
  }

  const joinedLabel = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : 'Member';

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileErr('');
    try {
      const dataUrl = await readSquareAvatarFile(file);
      setAvatar(dataUrl);
    } catch (err) {
      setProfileErr(err.message);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileErr('');
    setProfileMsg('');
    if (displayName.trim().length < 2) {
      return setProfileErr('Display name must be at least 2 characters.');
    }
    setSavingProfile(true);
    try {
      await updateProfile({ displayName: displayName.trim(), avatar });
      setProfileMsg('Profile updated.');
    } catch (err) {
      setProfileErr(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestPasswordCode = async (e) => {
    e.preventDefault();
    setPwdErr('');
    setPwdMsg('');

    if (newPassword.length < 8) {
      return setPwdErr('New password must be at least 8 characters.');
    }
    if (newPassword.toLowerCase().includes((user.displayName || '').trim().toLowerCase())) {
      return setPwdErr('Password cannot contain your display name.');
    }
    if (newPassword !== confirmPassword) {
      return setPwdErr('New passwords do not match.');
    }

    setSavingPwd(true);
    try {
      const res = await requestPasswordCode({
        currentPassword,
        newPassword,
        confirmPassword
      });
      setPwdMsg(res.message);
      setPwdStep('verify');
    } catch (err) {
      setPwdErr(err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  const handleConfirmPasswordChange = async (e) => {
    e.preventDefault();
    setPwdErr('');
    setPwdMsg('');
    if (!/^\d{6}$/.test(pwdCode.trim())) {
      return setPwdErr('Enter the 6-digit verification code.');
    }
    setSavingPwd(true);
    try {
      const res = await confirmPasswordChange(pwdCode.trim());
      setPwdMsg(res.message || 'Password updated.');
      setPwdStep('form');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdCode('');
    } catch (err) {
      setPwdErr(err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    switchTab('all');
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="overflow-hidden rounded-[24px] border border-[rgba(24,17,16,0.08)] bg-surface shadow-[0_12px_34px_rgba(24,17,16,0.06)]">
        {/* Top Unsplash Cover Banner */}
        <div className="relative z-0 h-32 sm:h-36 bg-[#271a17] overflow-hidden">
          <img
            src={coverUrl}
            alt="Profile cover"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/10 to-black/30" />
          <button
            type="button"
            onClick={handleSignOut}
            className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-black/35 hover:bg-black/50 backdrop-blur-sm border border-white/20 px-3 py-1 text-[11.5px] text-[#faf6f0] transition-colors cursor-pointer"
          >
            <LogOut className="h-3 w-3" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="relative z-10 px-6 pb-6">
          {/* Overlapping Avatar (z-10 so it is never clipped by cover banner) + Verified Pill */}
          <div className="-mt-10 flex items-end justify-between gap-3">
            <div className="rounded-full p-1 bg-surface shadow-[0_4px_14px_rgba(24,17,16,0.12)]">
              <UserAvatar user={{ ...user, displayName, avatar }} size="lg" />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-3 py-1 text-[11.5px] text-ink-secondary">
              <ShieldCheck className="h-3.5 w-3.5 text-bull" />
              <span>Verified</span>
            </div>
          </div>

          <div className="mt-3">
            <h1 className="text-[20px] font-normal text-ink leading-tight">
              {user.displayName}
            </h1>
            <p className="mt-0.5 text-[12.5px] text-ink-secondary">{user.email}</p>
          </div>

          {/* Clean 3-Stat Strip (Zero technical jargon) */}
          <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-[rgba(24,17,16,0.06)] bg-[#f6f3ee]/60 px-4 py-3 text-center">
            <div>
              <div className="text-[10.5px] uppercase tracking-[0.06em] text-ink-muted">Watchlist</div>
              <div className="ds-num mt-0.5 text-[15px] text-ink">{bookmarks.size}</div>
            </div>
            <div className="border-x border-[rgba(24,17,16,0.08)]">
              <div className="text-[10.5px] uppercase tracking-[0.06em] text-ink-muted">Universe</div>
              <div className="mt-0.5 text-[14px] text-ink">NIFTY 500</div>
            </div>
            <div>
              <div className="text-[10.5px] uppercase tracking-[0.06em] text-ink-muted">Joined</div>
              <div className="ds-num mt-0.5 text-[14px] text-ink">{joinedLabel}</div>
            </div>
          </div>

          {/* Profile Details Form with Common Primary Terracotta Save CTA */}
          <form onSubmit={handleSaveProfile} className="mt-6 pt-5 border-t border-[rgba(24,17,16,0.06)] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-normal text-ink">Profile Details</span>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 text-[12px] text-accent hover:underline cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Change photo</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
                {avatar && (
                  <button
                    type="button"
                    onClick={() => setAvatar(null)}
                    className="text-[12px] text-ink-secondary hover:text-bear cursor-pointer"
                  >
                    Use initials
                  </button>
                )}
              </div>
            </div>

            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Display Name"
              className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] text-ink focus:outline-none focus:border-accent/60 focus:bg-surface"
            />

            {profileErr && <p className="text-xs text-bear">{profileErr}</p>}
            {profileMsg && <p className="text-xs text-bull">{profileMsg}</p>}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="h-10 px-6 rounded-full bg-accent text-white text-[13px] font-normal shadow-[0_6px_18px_rgba(143,74,50,0.22)] hover:bg-accent-hover transition-colors disabled:opacity-50 cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>

          {/* Change Password with Bordered Secondary Terracotta CTA */}
          <div className="mt-6 pt-5 border-t border-[rgba(24,17,16,0.06)]">
            <div className="text-[13px] font-normal text-ink mb-3">Update Password</div>
            {pwdStep === 'form' ? (
              <form onSubmit={handleRequestPasswordCode} className="space-y-2.5">
                {user.provider !== 'google' && (
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] text-ink focus:outline-none focus:border-accent/60 focus:bg-surface"
                  />
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 8, no name)"
                    className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] text-ink focus:outline-none focus:border-accent/60 focus:bg-surface"
                  />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full h-11 rounded-full border border-[rgba(24,17,16,0.08)] bg-[#f6f3ee]/85 px-4 text-[13px] text-ink focus:outline-none focus:border-accent/60 focus:bg-surface"
                  />
                </div>

                {pwdErr && <p className="text-xs text-bear">{pwdErr}</p>}
                {pwdMsg && <p className="text-xs text-bull">{pwdMsg}</p>}

                <div className="pt-1 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPwd}
                    className="h-10 px-5 rounded-full border border-accent text-accent bg-transparent text-[12.5px] font-normal hover:bg-accent-soft/45 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {savingPwd ? 'Sending code...' : 'Verify & Update Password'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleConfirmPasswordChange} className="space-y-3">
                <p className="text-[12.5px] text-ink-secondary">
                  Enter the 6-digit verification code sent to <span className="text-ink">{user.email}</span>.
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pwdCode}
                  onChange={(e) => setPwdCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  autoFocus
                  className="ds-num w-full h-12 rounded-2xl border border-[rgba(24,17,16,0.12)] bg-[#f6f3ee]/85 text-center text-[22px] tracking-[0.35em] text-ink focus:outline-none focus:border-accent"
                />
                {pwdErr && <p className="text-xs text-bear">{pwdErr}</p>}
                <div className="flex items-center justify-between">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setPwdStep('form')}>
                    Cancel
                  </Button>
                  <button
                    type="submit"
                    disabled={savingPwd}
                    className="h-10 px-5 rounded-full bg-accent text-white text-[12.5px] font-normal shadow-[0_6px_18px_rgba(143,74,50,0.22)] hover:bg-accent-hover cursor-pointer"
                  >
                    {savingPwd ? 'Updating...' : 'Confirm Password'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
