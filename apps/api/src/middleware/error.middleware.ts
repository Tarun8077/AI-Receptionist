import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { ApiFailure } from '@ai-receptionist/shared';
import { logger } from '../lib/logger';
import { isProduction } from '../config/env';

/**
 * Operational errors we throw on purpose (404s, validation, auth failures).
 * Anything that is NOT an ApiError is treated as an unexpected bug: logged
 * loudly, and its details are hidden from the client in production.
 */
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static badRequest(message: string, code = 'BAD_REQUEST') {
    return new ApiError(400, code, message);
  }
  static unauthorized(message = 'Authentication required') {
    return new ApiError(401, 'UNAUTHORIZED', message);
  }
  static forbidden(message = 'You do not have access to this resource') {
    return new ApiError(403, 'FORBIDDEN', message);
  }
  static notFound(message = 'Resource not found') {
    return new ApiError(404, 'NOT_FOUND', message);
  }
  static conflict(message: string, code = 'CONFLICT') {
    return new ApiError(409, code, message);
  }
}

export function notFoundHandler(req: Request, res: Response) {
  const body: ApiFailure = {
    success: false,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} does not exist` },
  };
  res.status(404).json(body);
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  // Zod errors from request validation → 422 with field details
  if (err instanceof ZodError) {
    const body: ApiFailure = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: err.flatten().fieldErrors as Record<string, string[]>,
      },
    };
    res.status(422).json(body);
    return;
  }

  if (err instanceof ApiError) {
    const body: ApiFailure = {
      success: false,
      error: { code: err.code, message: err.message },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  // Unexpected error: log everything, expose nothing sensitive
  logger.error({ err, path: req.path, method: req.method }, 'Unhandled error');
  const body: ApiFailure = {
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: isProduction ? 'Something went wrong' : String(err),
    },
  };
  res.status(500).json(body);
}
