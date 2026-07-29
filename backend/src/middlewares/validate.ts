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
    if (schemas.query) req.query = await schemas.query.parseAsync(req.query) as Record<string, string>;
    if (schemas.params) req.params = await schemas.params.parseAsync(req.params) as Record<string, string>;
    next();
  });
