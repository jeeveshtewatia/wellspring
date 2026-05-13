import type { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@/config/env';
import { UnauthorizedError } from '@/shared/errors';
import type { AuthenticatedRequest } from '@/shared/context';

interface JwtPayload {
  creatorId: string;
  email: string;
}

/**
 * JWT authentication middleware.
 * Extracts token from Authorization header, verifies it,
 * and sets req.creatorId for tenant-scoped queries downstream.
 */
export function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or invalid Authorization header');
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.creatorId = payload.creatorId;
    // requestId already set by requestId middleware
    next();
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }
}
