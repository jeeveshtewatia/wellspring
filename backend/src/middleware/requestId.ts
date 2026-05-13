import { randomUUID } from 'crypto';
import type { Request, Response, NextFunction } from 'express';

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const id = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
  (req as Request & { requestId: string }).requestId = id;
  res.setHeader('X-Request-ID', id);
  next();
}
