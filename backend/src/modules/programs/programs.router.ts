import { Router } from 'express';
import { z } from 'zod';
import * as programsService from './programs.service';
import { authenticate } from '@/middleware/authenticate';
import { paginationSchema } from '@/shared/pagination';
import type { AuthenticatedRequest } from '@/shared/context';

const router = Router();

// All routes require authentication
router.use(authenticate as never);

// --- Schemas ---
const createProgramSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  description: z.string().max(2000).optional(),
});

const updateProgramSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  isPublished: z.boolean().optional(),
});

// --- Routes ---

router.get('/', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const { page, limit } = paginationSchema.parse(req.query);
    const result = await programsService.listPrograms(authReq.creatorId, page, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const program = await programsService.getProgram(req.params.id!, authReq.creatorId);
    res.json(program);
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const input = createProgramSchema.parse(req.body);
    const program = await programsService.createProgram(authReq.creatorId, input, authReq);
    res.status(201).json(program);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const input = updateProgramSchema.parse(req.body);
    const program = await programsService.updateProgram(
      req.params.id!,
      authReq.creatorId,
      input,
      authReq,
    );
    res.json(program);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const result = await programsService.deleteProgram(req.params.id!, authReq.creatorId, authReq);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export { router as programsRouter };
