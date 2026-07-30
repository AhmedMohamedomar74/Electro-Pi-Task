import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { catchAsync } from '../utils/catchAsync.js';

type ValidationSchemas = {
  body?: z.ZodSchema;
  query?: z.ZodSchema;
  params?: z.ZodSchema;
};

export const validate = (schemas: ValidationSchemas) =>
  catchAsync(async (req: Request, _res: Response, next: NextFunction) => {
    if (schemas.body) req.body = await schemas.body.parseAsync(req.body);
    if (schemas.query) {
      const parsed = await schemas.query.parseAsync(req.query);
      Object.defineProperty(req, 'query', { get: () => parsed, configurable: true });
    }
    if (schemas.params) {
      const parsed = await schemas.params.parseAsync(req.params);
      Object.defineProperty(req, 'params', { get: () => parsed, configurable: true });
    }
    next();
  });
