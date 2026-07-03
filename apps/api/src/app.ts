import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';
import { env } from './config/env';
import { logger } from './lib/logger';
import { healthRouter } from './routes/health.route';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

/**
 * App factory (instead of a module-level singleton) so tests can build a fresh
 * app instance and Supertest it without opening a port.
 */
export function buildApp() {
  const app = express();

  // Behind Railway/Render's proxy in production — needed for correct client
  // IPs (rate limiting) and secure cookies.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true, // refresh token travels as an httpOnly cookie
    }),
  );

  // NOTE: when Twilio/Razorpay webhooks arrive (Phases 7/9), their routes must
  // be mounted BEFORE the JSON body parser with raw-body capture, because
  // signature verification needs the untouched payload.
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === '/health' },
    }),
  );

  app.use(healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
