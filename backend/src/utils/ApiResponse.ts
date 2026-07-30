import type { Response } from 'express';

export const sendSuccess = <T>(
  res: Response,
  statusCode: number,
  data: T,
  message = 'Success',
  meta?: Record<string, unknown>,
): void => {
  res.status(statusCode).json({ success: true, message, data, ...(meta ? { meta } : {}) });
};

export const sendError = (res: Response, statusCode: number, message: string, errors?: unknown): void => {
  res.status(statusCode).json({ success: false, message, ...(errors ? { errors } : {}) });
};
