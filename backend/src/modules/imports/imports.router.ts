import { Router } from 'express';
import { z } from 'zod';
import * as importsService from './imports.service';
import { authenticate } from '@/middleware/authenticate';
import type { AuthenticatedRequest } from '@/shared/context';

const router = Router();

router.use(authenticate as never);

const importSchema = z.object({
  clientImportId: z.string().min(1, 'clientImportId is required').max(200),
  csvContent: z.string().min(1, 'CSV content is required'),
});

// Bulk CSV import sessions into a program
router.post('/programs/:programId/sessions/import', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const { clientImportId, csvContent } = importSchema.parse(req.body);
    const result = await importsService.importSessions(
      req.params.programId!,
      authReq.creatorId,
      clientImportId,
      csvContent,
      authReq,
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// Get import batch status/results
router.get('/imports/:id', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const batch = await importsService.getImportBatch(req.params.id!, authReq.creatorId);
    res.json(batch);
  } catch (err) {
    next(err);
  }
});

export { router as importsRouter };
