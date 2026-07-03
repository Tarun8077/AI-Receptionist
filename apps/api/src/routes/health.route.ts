import { Router } from 'express';
import type { ApiSuccess, HealthStatus } from '@ai-receptionist/shared';
import { env } from '../config/env';

/**
 * Liveness endpoint. Railway/Render hit this to decide whether to restart the
 * service; we'll also use it for uptime monitoring. DB/Redis connectivity
 * checks get added here in later phases.
 */
export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  const body: ApiSuccess<HealthStatus> = {
    success: true,
    data: {
      status: 'ok',
      service: 'ai-receptionist-api',
      version: process.env.npm_package_version ?? '0.1.0',
      environment: env.NODE_ENV,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  };
  res.json(body);
});
