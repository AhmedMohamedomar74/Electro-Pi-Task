import type { Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: (err: unknown) => void,
): void => {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
    return;
  }

  if (err instanceof ZodError) {
    const formatted = flattenZodError(err);
    res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: formatted,
    });
    return;
  }

  logger.error({ err }, 'Unhandled error');

  res.status(500).json({
    success: false,
    message: env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
};

function flattenZodError(err: ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  const tree = treeifyZodError(err);
  for (const [path, issues] of Object.entries(tree)) {
    result[path] = (issues as Array<{ message: string }>).map((i) => i.message);
  }
  return result;
}

function treeifyZodError(err: ZodError): Record<string, unknown> {
  const tree: Record<string, unknown[]> = {};
  for (const issue of err.issues) {
    const path = issue.path.join('.') || '_root';
    if (!tree[path]) tree[path] = [];
    tree[path].push({ message: issue.message });
  }
  return tree as unknown as Record<string, unknown>;
}
