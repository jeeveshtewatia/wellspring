import { Router } from 'express';
import { z } from 'zod';
import * as auditService from './audit.service';
import { authenticate } from '@/middleware/authenticate';
import { paginationSchema } from '@/shared/pagination';
import type { AuthenticatedRequest } from '@/shared/context';

const router = Router();

router.use(authenticate as never);

const auditFilterSchema = paginationSchema.extend({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  action: z.enum(['CREATE', 'UPDATE', 'DELETE', 'IMPORT', 'REORDER']).optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const authReq = req as unknown as AuthenticatedRequest;
    const { page, limit, ...filters } = auditFilterSchema.parse(req.query);
    const result = await auditService.listAuditLogs(authReq.creatorId, page, limit, filters);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export { router as auditRouter };
