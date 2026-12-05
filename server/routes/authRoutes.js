import express from 'express';
import {
  authRateLimit,
  confirmPasswordChange,
  getAuthConfig,
  getMe,
  googleLogin,
  login,
  logout,
  register,
  requestPasswordChangeCode,
  resendVerificationCode,
  updateProfile,
  verifyRegistration
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/auth/config', getAuthConfig);
router.get('/auth/me', requireAuth, getMe);
router.post('/auth/register', authRateLimit(15, 10 * 60 * 1000), register);
router.post('/auth/verify-email', authRateLimit(20, 10 * 60 * 1000), verifyRegistration);
router.post('/auth/resend-code', authRateLimit(10, 10 * 60 * 1000), resendVerificationCode);
router.post('/auth/login', authRateLimit(20, 10 * 60 * 1000), login);
router.post('/auth/google', authRateLimit(20, 10 * 60 * 1000), googleLogin);
router.post('/auth/logout', logout);
router.patch('/auth/profile', requireAuth, updateProfile);
router.post('/auth/password/request-code', requireAuth, authRateLimit(10, 10 * 60 * 1000), requestPasswordChangeCode);
router.post('/auth/password/confirm', requireAuth, authRateLimit(15, 10 * 60 * 1000), confirmPasswordChange);

export default router;
