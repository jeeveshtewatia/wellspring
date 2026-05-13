import type { Request } from 'express';

/**
 * Typed request with authenticated creator context.
 * Set by authenticate middleware after JWT verification.
 */
export interface AuthenticatedRequest extends Request {
  creatorId: string;
  requestId: string;
}
