import pino from 'pino';
import { env } from '@/config/env';

export const logger = pino({
  level: env.LOG_LEVEL,
  messageKey: 'message',
  timestamp: pino.stdTimeFunctions.isoTime,
  ...(env.NODE_ENV === 'development' && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname',
      },
    },
  }),
  ...(env.NODE_ENV === 'test' && {
    level: env.LOG_LEVEL === 'debug' ? 'debug' : 'silent',
  }),
  base: { env: env.NODE_ENV },
  redact: {
    paths: ['*.password', '*.passwordHash', '*.token', '*.secret', 'authorization'],
    censor: '[REDACTED]',
  },
});

export type Logger = typeof logger;
