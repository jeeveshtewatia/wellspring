import { Router } from 'express';
import { z } from 'zod';
import * as authService from './auth.service';
import { authenticate } from '@/middleware/authenticate';
import { authLimiter } from '@/middleware/rateLimiter';
import type { AuthenticatedRequest } from '@/shared/context';

const router = Router();

// --- Schemas (colocated) ---
const signupSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required').max(100),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

const resetPasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

// --- Routes ---

router.post('/signup', authLimiter, async (req, res, next) => {
  try {
    const input = signupSchema.parse(req.body);
    const result = await authService.signup(input);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await authService.login(input);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post(
  '/reset-password',
  authenticate as never,
  async (req, res, next) => {
    try {
      const authReq = req as unknown as AuthenticatedRequest;
      const input = resetPasswordSchema.parse(req.body);
      const result = await authService.resetPassword(authReq.creatorId, input);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);

router.get('/me', authenticate as never, async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const result = await authService.getMe(authReq.creatorId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export { router as authRouter };
