import type { Request, Response } from 'express';
import { ApiError } from '../utils/ApiError.js';

export const notFound = (_req: Request, _res: Response, next: (err: unknown) => void): void => {
  next(ApiError.notFound());
};
