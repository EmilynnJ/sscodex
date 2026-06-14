import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { isProduction } from '../config/env';
import { logger } from '../logger';

export const notFound: ErrorRequestHandler = (error, request, response, next) => {
  next(error);
};

export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  const status = error.statusCode ?? error.status ?? (error instanceof ZodError ? 400 : 500);
  const message =
    error instanceof ZodError
      ? 'Invalid request body'
      : status >= 500 && isProduction
        ? 'Internal server error'
        : error.message || 'Internal server error';

  logger.error({
    route: request.originalUrl,
    userId: request.currentUser?.id,
    error: error.message
  });

  response.status(status).json({
    error: message,
    details: error instanceof ZodError ? error.flatten() : undefined
  });
};
