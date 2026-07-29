import jwt from 'jsonwebtoken';
import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';
import type { Role } from '../generated/prisma-client/client.js';
import type { JwtPayload } from 'jsonwebtoken';

const ROLE_SECRETS: Record<Role, string> = {
  ADMIN: env.JWT_SECRET_ADMIN,
  MEMBER: env.JWT_SECRET_MEMBER,
};

interface AccessTokenPayload extends JwtPayload {
  sub: string;
  role: Role;
  email: string;
}

export const signAccessToken = (payload: { id: string; role: Role; email: string }): string =>
  jwt.sign(
    { sub: payload.id, role: payload.role, email: payload.email },
    ROLE_SECRETS[payload.role],
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN } as jwt.SignOptions,
  );

export const verifyAccessToken = (scheme: string, token: string): AccessTokenPayload => {
  if (scheme !== 'ADMIN' && scheme !== 'MEMBER') {
    throw ApiError.unauthorized('Invalid authorization scheme');
  }

  let payload: AccessTokenPayload;
  try {
    payload = jwt.verify(token, ROLE_SECRETS[scheme as Role]) as AccessTokenPayload;
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  if (payload.role !== scheme) {
    throw ApiError.unauthorized('Token role mismatch');
  }

  return payload;
};
