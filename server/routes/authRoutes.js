import { Router } from 'express';
import {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  deleteAccount,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { verifyOrigin, verifyCsrf } from '../middleware/csrf.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validateBody } from '../middleware/validate.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  deleteAccountSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post('/register', authLimiter, verifyOrigin, validateBody(registerSchema), register);
router.post('/login', authLimiter, verifyOrigin, validateBody(loginSchema), login);
router.post('/logout', verifyOrigin, logout);

router.get('/me', requireAuth, getMe);
router.patch('/profile', requireAuth, verifyOrigin, verifyCsrf, validateBody(updateProfileSchema), updateProfile);
router.patch(
  '/password',
  requireAuth,
  verifyOrigin,
  verifyCsrf,
  validateBody(changePasswordSchema),
  changePassword
);
router.delete(
  '/account',
  requireAuth,
  verifyOrigin,
  verifyCsrf,
  validateBody(deleteAccountSchema),
  deleteAccount
);

export default router;
