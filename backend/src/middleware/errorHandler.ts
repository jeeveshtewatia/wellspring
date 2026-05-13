import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { isAppError, ValidationError } from '@/shared/errors';
import { logger } from '@/lib/logger';

interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId: string;
  };
}

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const requestId = (req as Request & { requestId?: string }).requestId ?? 'unknown';
  const creatorId = (req as Request & { creatorId?: string }).creatorId;

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: err.flatten().fieldErrors,
        requestId,
      },
    } satisfies ErrorResponse);
    return;
  }

  if (isAppError(err)) {
    const logLevel = err.statusCode >= 500 ? 'error' : 'warn';
    logger[logLevel](
      { requestId, creatorId, code: err.code, statusCode: err.statusCode },
      err.message,
    );
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        requestId,
        ...(err instanceof ValidationError && err.details
          ? { details: err.details }
          : {}),
      },
    } satisfies ErrorResponse);
    return;
  }

  logger.error(
    {
      requestId,
      creatorId,
      err:
        err instanceof Error
          ? { message: err.message, stack: err.stack, name: err.name }
          : err,
    },
    'Unhandled error',
  );

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      requestId,
    },
  } satisfies ErrorResponse);
}
