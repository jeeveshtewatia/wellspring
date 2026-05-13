import { Router } from 'express';
import { z } from 'zod';
import * as sessionsService from './sessions.service';
import { authenticate } from '@/middleware/authenticate';
import type { AuthenticatedRequest } from '@/shared/context';

const router = Router();

router.use(authenticate as never);

// --- Schemas ---
const createSessionSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(2000).optional(),
  duration: z.number().int().positive().optional(),
  instructorName: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  type: z.enum(['AUDIO', 'VIDEO']).optional(),
  videoUrl: z.string().url().optional(),
});

const updateSessionSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  duration: z.number().int().positive().optional(),
  instructorName: z.string().max(100).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  type: z.enum(['AUDIO', 'VIDEO']).optional(),
  videoUrl: z.string().url().optional(),
  mediaKey: z.string().optional(),
});

const reorderSchema = z.object({
  sessionIds: z.array(z.string()).min(1, 'At least one session ID required'),
});

// --- Routes ---

// List sessions for a program
router.get('/programs/:programId/sessions', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const sessions = await sessionsService.listSessions(req.params.programId!, authReq.creatorId);
    res.json(sessions);
  } catch (err) {
    next(err);
  }
});

// Create session in a program
router.post('/programs/:programId/sessions', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const input = createSessionSchema.parse(req.body);
    const session = await sessionsService.createSession(
      req.params.programId!,
      authReq.creatorId,
      input,
      authReq,
    );
    res.status(201).json(session);
  } catch (err) {
    next(err);
  }
});

// Reorder sessions in a program
router.patch('/programs/:programId/sessions/reorder', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const { sessionIds } = reorderSchema.parse(req.body);
    const sessions = await sessionsService.reorderSessions(
      req.params.programId!,
      authReq.creatorId,
      sessionIds,
      authReq,
    );
    res.json(sessions);
  } catch (err) {
    next(err);
  }
});

// Get single session
router.get('/sessions/:id', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const session = await sessionsService.getSession(req.params.id!, authReq.creatorId);
    res.json(session);
  } catch (err) {
    next(err);
  }
});

// Update session
router.put('/sessions/:id', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const input = updateSessionSchema.parse(req.body);
    const session = await sessionsService.updateSession(
      req.params.id!,
      authReq.creatorId,
      input,
      authReq,
    );
    res.json(session);
  } catch (err) {
    next(err);
  }
});

// Delete session
router.delete('/sessions/:id', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const result = await sessionsService.deleteSession(req.params.id!, authReq.creatorId, authReq);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export { router as sessionsRouter };
