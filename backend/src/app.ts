import express, { type Request, type Response, type NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';

import { env } from '@/config/env';
import { logger } from '@/lib/logger';
import { requestIdMiddleware } from '@/middleware/requestId';
import { errorHandler } from '@/middleware/errorHandler';
import { apiLimiter } from '@/middleware/rateLimiter';

import { authRouter } from '@/modules/auth/auth.router';
import { programsRouter } from '@/modules/programs/programs.router';
import { sessionsRouter } from '@/modules/sessions/sessions.router';
import { auditRouter } from '@/modules/audit/audit.router';
import { importsRouter } from '@/modules/imports/imports.router';
import { uploadsRouter } from '@/modules/uploads/uploads.router';
import { prisma } from './lib/prisma';

export function createApp() {
  const app = express();

  // 1. Request ID — must be first for log correlation
  app.use(requestIdMiddleware);

  // 2. Structured HTTP request logging
  app.use(
    pinoHttp({
      logger,
      customProps: (req: Request, _res: Response) => ({
        request_id: (req as Request & { requestId?: string }).requestId,
        creator_id: (req as Request & { creatorId?: string }).creatorId ?? undefined,
      }),
      autoLogging: {
        ignore: (req) => req.url === '/health',
      },
      customLogLevel: (_req, res, err) => {
        if (err || (res.statusCode ?? 0) >= 500) return 'error';
        if ((res.statusCode ?? 0) >= 400) return 'warn';
        return 'info';
      },
    }),
  );

  // 3. Security headers
  app.use(helmet());

  // 4. CORS
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
      exposedHeaders: ['X-Request-ID'],
    }),
  );

  // 5. Body parsing
  app.use(express.json({ limit: '2mb' }));

  // 6. Rate limiting
  app.use('/api/', apiLimiter);

  // 7. Health check
  app.get('/health', async (_req: Request, res: Response) => {
    try {
      // Ping the database
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      res.status(503).json({
        status: 'unhealthy',
        database: 'disconnected',
        timestamp: new Date().toISOString()
      });
    }
  });

  // 8. Feature routes
  app.use('/api/auth', authRouter);
  app.use('/api/programs', programsRouter);
  app.use('/api', sessionsRouter);        // /api/programs/:id/sessions + /api/sessions/:id
  app.use('/api/audit', auditRouter);
  app.use('/api', importsRouter);          // /api/programs/:id/sessions/import + /api/imports/:id
  app.use('/api/uploads', uploadsRouter);

  // 9. 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  // 10. Centralized error handler — must be last
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    errorHandler(err, req, res, next);
  });

  return app;
}
