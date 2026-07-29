import crypto from 'node:crypto';

export const generateOtp = (): string =>
  crypto.randomInt(100_000, 999_999).toString();

export const generateOpaqueToken = (): string =>
  crypto.randomBytes(32).toString('hex');
