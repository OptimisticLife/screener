import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import db from '../db/index.js';
import {
  clearAuthCookie,
  sanitizeUser,
  setAuthCookie,
  signAuthToken
} from '../middleware/authMiddleware.js';
import { isEmailConfigured, sendVerificationEmail } from '../services/emailService.js';

const ALLOWED_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'outlook.in'
]);

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || undefined);

// Lightweight in-memory rate limiter for auth routes
const rateBuckets = new Map();
export function authRateLimit(maxHits = 20, windowMs = 10 * 60 * 1000) {
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > maxHits) {
      return res.status(429).json({
        error: 'Too many attempts. Please wait a few minutes and try again.'
      });
    }
    next();
  };
}

function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

function isAllowedEmail(email) {
  const match = email.match(/^[^\s@]+@([^\s@]+\.[^\s@]+)$/);
  if (!match) return false;
  return ALLOWED_EMAIL_DOMAINS.has(match[1].toLowerCase());
}

function validateDisplayName(raw) {
  const name = String(raw || '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 50) {
    return { ok: false, error: 'Display name must be between 2 and 50 characters.' };
  }
  return { ok: true, value: name };
}

function validatePassword(password, displayName = '', email = '') {
  const pwd = String(password || '');
  if (pwd.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters long.' };
  }
  if (pwd.length > 128) {
    return { ok: false, error: 'Password is too long.' };
  }
  const lowerPwd = pwd.toLowerCase();
  const cleanName = String(displayName || '').trim().toLowerCase();
  if (cleanName.length >= 2 && lowerPwd.includes(cleanName)) {
    return { ok: false, error: 'Password cannot contain your display name.' };
  }
  const tokens = cleanName.split(/\s+/).filter((t) => t.length >= 3);
  for (const tok of tokens) {
    if (lowerPwd.includes(tok)) {
      return { ok: false, error: 'Password cannot contain parts of your display name.' };
    }
  }
  const localPart = String(email || '').split('@')[0]?.toLowerCase() || '';
  if (localPart.length >= 4 && lowerPwd.includes(localPart)) {
    return { ok: false, error: 'Password cannot contain your email username.' };
  }
  return { ok: true };
}

function validateAvatar(avatar) {
  if (!avatar) return { ok: true, value: null };
  if (typeof avatar !== 'string') {
    return { ok: false, error: 'Invalid profile image format.' };
  }
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)) {
    return { ok: false, error: 'Profile image must be a valid PNG, JPEG, or WebP image.' };
  }
  if (avatar.length > 350000) {
    return { ok: false, error: 'Profile image is too large. Please choose a smaller square image.' };
  }
  return { ok: true, value: avatar };
}

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(code, email) {
  return crypto
    .createHash('sha256')
    .update(`${code}:${email}:${process.env.JWT_SECRET}`)
    .digest('hex');
}

function verifyOtpHash(code, email, expectedHex) {
  const actual = Buffer.from(hashOtp(String(code || '').trim(), email), 'hex');
  const expected = Buffer.from(expectedHex || '', 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function getAuthConfig(req, res) {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || null,
    emailConfigured: isEmailConfigured(),
    allowedDomains: ['gmail.com', 'outlook.com', 'hotmail.com', 'live.com']
  });
}

export function getMe(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

export async function register(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const email = normalizeEmail(req.body?.email);
    if (!isAllowedEmail(email)) {
      return res.status(400).json({
        error: 'Only Google (@gmail.com) and Outlook (@outlook.com, @hotmail.com, @live.com) emails are supported.'
      });
    }

    const nameCheck = validateDisplayName(req.body?.displayName);
    if (!nameCheck.ok) return res.status(400).json({ error: nameCheck.error });

    const password = String(req.body?.password || '');
    const confirmPassword = String(req.body?.confirmPassword || '');
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const pwdCheck = validatePassword(password, nameCheck.value, email);
    if (!pwdCheck.ok) return res.status(400).json({ error: pwdCheck.error });

    const avatarCheck = validateAvatar(req.body?.avatar);
    if (!avatarCheck.ok) return res.status(400).json({ error: avatarCheck.error });

    const existing = await mongoDb.collection('users').findOne({ email });
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists. Please sign in.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const code = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await mongoDb.collection('email_verifications').updateOne(
      { email, purpose: 'register' },
      {
        $set: {
          email,
          purpose: 'register',
          codeHash: hashOtp(code, email),
          attempts: 0,
          expiresAt,
          pendingUser: {
            email,
            displayName: nameCheck.value,
            passwordHash,
            avatar: avatarCheck.value,
            provider: 'local'
          }
        }
      },
      { upsert: true }
    );

    const mailRes = await sendVerificationEmail({
      to: email,
      displayName: nameCheck.value,
      code,
      purpose: 'register'
    });

    res.json({
      requiresVerification: true,
      email,
      emailSent: mailRes.sent,
      emailConfigured: mailRes.configured,
      message: mailRes.sent
        ? `Verification code sent to ${email}.`
        : `Verification code generated (SMTP not configured — check server logs).`
    });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

export async function verifyRegistration(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const email = normalizeEmail(req.body?.email);
    const code = String(req.body?.code || '').trim();
    if (!email || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
    }

    const record = await mongoDb
      .collection('email_verifications')
      .findOne({ email, purpose: 'register' });

    if (!record || !record.expiresAt || new Date(record.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'Verification code expired. Please register again.' });
    }

    if ((record.attempts || 0) >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new code.' });
    }

    if (!verifyOtpHash(code, email, record.codeHash)) {
      await mongoDb
        .collection('email_verifications')
        .updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
      return res.status(400).json({ error: 'Invalid verification code.' });
    }

    const pending = record.pendingUser;
    const now = new Date().toISOString();
    const newUser = {
      email: pending.email,
      displayName: pending.displayName,
      passwordHash: pending.passwordHash,
      avatar: pending.avatar || null,
      provider: 'local',
      emailVerified: true,
      tokenVersion: 0,
      watchlistIds: [],
      watchlistLists: [],
      watchlistPlans: {},
      createdAt: now,
      updatedAt: now
    };

    try {
      const insertRes = await mongoDb.collection('users').insertOne(newUser);
      newUser._id = insertRes.insertedId;
    } catch (dupErr) {
      if (dupErr.code === 11000) {
        return res.status(409).json({ error: 'Account already exists. Please sign in.' });
      }
      throw dupErr;
    }

    await mongoDb.collection('email_verifications').deleteOne({ _id: record._id });

    const token = signAuthToken(newUser);
    setAuthCookie(res, token);

    const includeToken = req.headers['x-client-platform'] === 'mobile';
    res.status(201).json({ user: sanitizeUser(newUser), ...(includeToken ? { token } : {}) });
  } catch (err) {
    console.error('Verify registration error:', err.message);
    res.status(500).json({ error: 'Verification failed.' });
  }
}

export async function resendVerificationCode(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const email = normalizeEmail(req.body?.email);
    const purpose = req.body?.purpose === 'password_change' ? 'password_change' : 'register';
    const record = await mongoDb
      .collection('email_verifications')
      .findOne({ email, purpose });

    if (!record) {
      return res.status(404).json({ error: 'No pending verification found for this email.' });
    }

    const code = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await mongoDb.collection('email_verifications').updateOne(
      { _id: record._id },
      { $set: { codeHash: hashOtp(code, email), attempts: 0, expiresAt } }
    );

    const mailRes = await sendVerificationEmail({
      to: email,
      displayName: record.pendingUser?.displayName || 'Trader',
      code,
      purpose
    });

    res.json({
      emailSent: mailRes.sent,
      emailConfigured: mailRes.configured,
      message: mailRes.sent
        ? `A new verification code was sent to ${email}.`
        : `New verification code generated (SMTP not configured — check server logs).`
    });
  } catch (err) {
    res.status(500).json({ error: 'Could not resend verification code.' });
  }
}

export async function login(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || '');

    if (!isAllowedEmail(email) || !password) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const user = await mongoDb.collection('users').findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (!user.passwordHash) {
      return res.status(400).json({
        error: 'This account uses Google Sign-In. Please continue with Google.'
      });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    const includeToken = req.headers['x-client-platform'] === 'mobile';
    res.json({ user: sanitizeUser(user), ...(includeToken ? { token } : {}) });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Sign in failed.' });
  }
}

export async function googleLogin(req, res) {
  try {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(503).json({ error: 'Google Sign-In is not configured on the server.' });
    }

    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const credential = String(req.body?.credential || '');
    if (!credential) {
      return res.status(400).json({ error: 'Google credential is required.' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({ error: 'Google account email is not verified.' });
    }

    const email = normalizeEmail(payload.email);
    if (!isAllowedEmail(email)) {
      return res.status(400).json({ error: 'Only Google and Outlook emails are supported.' });
    }

    let user = await mongoDb.collection('users').findOne({ email });
    const now = new Date().toISOString();

    if (!user) {
      const displayName = validateDisplayName(payload.name || email.split('@')[0]).value || 'Trader';
      const doc = {
        email,
        displayName,
        passwordHash: null,
        avatar: payload.picture || null,
        provider: 'google',
        emailVerified: true,
        tokenVersion: 0,
        watchlistIds: [],
        watchlistLists: [],
        watchlistPlans: {},
        createdAt: now,
        updatedAt: now
      };
      const insertRes = await mongoDb.collection('users').insertOne(doc);
      user = { ...doc, _id: insertRes.insertedId };
    } else if (!user.emailVerified) {
      await mongoDb
        .collection('users')
        .updateOne({ _id: user._id }, { $set: { emailVerified: true, updatedAt: now } });
      user.emailVerified = true;
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    const includeToken = req.headers['x-client-platform'] === 'mobile';
    res.json({ user: sanitizeUser(user), ...(includeToken ? { token } : {}) });
  } catch (err) {
    console.error('Google login error:', err.message);
    res.status(401).json({ error: 'Google authentication failed.' });
  }
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.json({ success: true });
}

export async function updateProfile(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const updates = { updatedAt: new Date().toISOString() };

    if (req.body?.displayName !== undefined) {
      const nameCheck = validateDisplayName(req.body.displayName);
      if (!nameCheck.ok) return res.status(400).json({ error: nameCheck.error });
      updates.displayName = nameCheck.value;
    }

    if (req.body?.avatar !== undefined) {
      const avatarCheck = validateAvatar(req.body.avatar);
      if (!avatarCheck.ok) return res.status(400).json({ error: avatarCheck.error });
      updates.avatar = avatarCheck.value;
    }

    const result = await mongoDb.collection('users').findOneAndUpdate(
      { _id: req.user._id },
      { $set: updates },
      { returnDocument: 'after' }
    );

    res.json({ user: sanitizeUser(result) });
  } catch (err) {
    console.error('Update profile error:', err.message);
    res.status(500).json({ error: 'Could not update profile.' });
  }
}

export async function requestPasswordChangeCode(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const user = req.user;
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    const confirmPassword = String(req.body?.confirmPassword || '');

    if (user.passwordHash) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required.' });
      }
      const ok = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!ok) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New passwords do not match.' });
    }

    const pwdCheck = validatePassword(newPassword, user.displayName, user.email);
    if (!pwdCheck.ok) return res.status(400).json({ error: pwdCheck.error });

    const newPasswordHash = await bcrypt.hash(newPassword, 12);
    const code = generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await mongoDb.collection('email_verifications').updateOne(
      { email: user.email, purpose: 'password_change' },
      {
        $set: {
          email: user.email,
          purpose: 'password_change',
          codeHash: hashOtp(code, user.email),
          attempts: 0,
          expiresAt,
          pendingPasswordHash: newPasswordHash,
          pendingUser: { displayName: user.displayName }
        }
      },
      { upsert: true }
    );

    const mailRes = await sendVerificationEmail({
      to: user.email,
      displayName: user.displayName,
      code,
      purpose: 'password_change'
    });

    res.json({
      requiresVerification: true,
      emailSent: mailRes.sent,
      emailConfigured: mailRes.configured,
      message: mailRes.sent
        ? `Verification code sent to ${user.email}.`
        : `Verification code generated (SMTP not configured — check server logs).`
    });
  } catch (err) {
    console.error('Request password change error:', err.message);
    res.status(500).json({ error: 'Could not initiate password change.' });
  }
}

export async function confirmPasswordChange(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const user = req.user;
    const code = String(req.body?.code || '').trim();
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
    }

    const record = await mongoDb
      .collection('email_verifications')
      .findOne({ email: user.email, purpose: 'password_change' });

    if (!record || !record.expiresAt || new Date(record.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'Verification code expired. Please try again.' });
    }

    if ((record.attempts || 0) >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new code.' });
    }

    if (!verifyOtpHash(code, user.email, record.codeHash)) {
      await mongoDb
        .collection('email_verifications')
        .updateOne({ _id: record._id }, { $inc: { attempts: 1 } });
      return res.status(400).json({ error: 'Invalid verification code.' });
    }

    const nextVersion = (user.tokenVersion || 0) + 1;
    const updatedUser = await mongoDb.collection('users').findOneAndUpdate(
      { _id: user._id },
      {
        $set: {
          passwordHash: record.pendingPasswordHash,
          tokenVersion: nextVersion,
          updatedAt: new Date().toISOString()
        }
      },
      { returnDocument: 'after' }
    );

    await mongoDb.collection('email_verifications').deleteOne({ _id: record._id });

    const token = signAuthToken(updatedUser);
    setAuthCookie(res, token);

    res.json({ user: sanitizeUser(updatedUser), message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Confirm password change error:', err.message);
    res.status(500).json({ error: 'Could not update password.' });
  }
}
