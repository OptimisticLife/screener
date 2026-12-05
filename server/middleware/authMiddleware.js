import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import db from '../db/index.js';

export const AUTH_COOKIE_NAME = 'breezytrade_token';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET is not properly configured on the server.');
  }
  return secret;
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      tv: user.tokenVersion || 0
    },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      expiresIn: '1d'
    }
  );
}

export function setAuthCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 1 Day
    path: '/'
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/'
  });
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
    avatar: user.avatar || null,
    provider: user.provider || 'local',
    emailVerified: Boolean(user.emailVerified),
    createdAt: user.createdAt
  };
}

export async function requireAuth(req, res, next) {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = cookieToken || bearerToken;

    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const payload = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    const mongoDb = db.getMongoDb();
    if (!mongoDb) {
      return res.status(503).json({ error: 'Database unavailable.' });
    }

    const user = await mongoDb.collection('users').findOne({ _id: new ObjectId(payload.sub) });
    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Session no longer valid.' });
    }

    if ((user.tokenVersion || 0) !== (payload.tv || 0)) {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    }

    req.user = user;
    next();
  } catch (err) {
    clearAuthCookie(res);
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
}
