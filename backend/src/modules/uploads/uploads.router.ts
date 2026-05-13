import { Router } from 'express';
import { z } from 'zod';
import * as uploadsService from './uploads.service';
import { authenticate } from '@/middleware/authenticate';
import type { AuthenticatedRequest } from '@/shared/context';

const router = Router();

router.use(authenticate as never);

const presignedUrlSchema = z.object({
  programId: z.string(),
  sessionId: z.string(),
  filename: z.string().min(1).max(255),
  contentType: z.string().min(1),
});

router.post('/presigned-url', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const input = presignedUrlSchema.parse(req.body);
    const result = await uploadsService.requestPresignedUrl(authReq.creatorId, input, authReq);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export { router as uploadsRouter };
