import { pino } from 'pino';
import { env, isProduction } from '../config/env';

/**
 * Structured JSON logs in production (parseable by Railway/log aggregators),
 * human-readable pretty logs in development.
 */
export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : 'info',
  ...(isProduction
    ? {}
    : {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
        },
      }),
});
