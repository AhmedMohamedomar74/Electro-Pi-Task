import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../config/jwt.js';
import { ApiError } from '../utils/ApiError.js';
import { catchAsync } from '../utils/catchAsync.js';

export const authenticate = catchAsync(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header) throw ApiError.unauthorized('Missing Authorization header');

  const parts = header.split(' ');
  if (parts.length !== 2) throw ApiError.unauthorized('Malformed Authorization header');

  const [scheme, token] = parts;
  const payload = verifyAccessToken(scheme, token);
  req.user = { id: payload.sub, role: payload.role, email: payload.email };
  next();
});
