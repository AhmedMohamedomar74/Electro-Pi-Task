import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { generateOpaqueToken } from '../../utils/otp.js';
import { sha256 } from '../../utils/hash.js';
import { hashPassword } from '../../utils/password.js';
import { events, USER_VERIFICATION_REQUESTED } from '../../lib/events.js';
import { ApiError } from '../../utils/ApiError.js';
import type { PaginationQuery } from '../../utils/pagination.js';
import { toSkipTake } from '../../utils/pagination.js';

export const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isVerified: true,
  createdAt: true,
} as const;

export const listUsers = async (pagination: PaginationQuery) => {
  const { skip, take } = toSkipTake(pagination);
  const [users, total] = await Promise.all([
    prisma.user.findMany({ select: safeUserSelect, orderBy: { createdAt: 'desc' }, skip, take }),
    prisma.user.count(),
  ]);
  return { users, total };
};

export const createUser = async (body: { name: string; email: string; password: string; role: 'ADMIN' | 'MEMBER' }) => {
  const existing = await prisma.user.findUnique({ where: { email: body.email } });
  if (existing) throw ApiError.conflict('Email already registered');

  const hashedPassword = await hashPassword(body.password);
  const token = generateOpaqueToken();
  const tokenHash = sha256(token);
  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${token}&email=${encodeURIComponent(body.email)}`;

  const user = await prisma.user.create({
    data: {
      name: body.name,
      email: body.email,
      hashedPassword,
      role: body.role,
      isVerified: false,
      verificationTokenHash: tokenHash,
      verificationTokenExpiresAt: new Date(Date.now() + env.OTP_EXPIRES_IN_MINUTES * 60 * 1000),
    },
    select: safeUserSelect,
  });

  events.emit(USER_VERIFICATION_REQUESTED, { email: user.email, name: user.name, verifyUrl });

  return user;
};

export const updateUser = async (
  id: string,
  body: { name?: string; email?: string; role?: 'ADMIN' | 'MEMBER' },
) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw ApiError.notFound('User not found');

  const updateData: Record<string, unknown> = {};

  if (body.name !== undefined) updateData.name = body.name;
  if (body.role !== undefined) updateData.role = body.role;

  if (body.email !== undefined && body.email !== user.email) {
    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) throw ApiError.conflict('Email already taken');

    updateData.email = body.email;
    updateData.isVerified = false;

    const token = generateOpaqueToken();
    const tokenHash = sha256(token);
    const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${token}&email=${encodeURIComponent(body.email)}`;

    updateData.verificationTokenHash = tokenHash;
    updateData.verificationTokenExpiresAt = new Date(Date.now() + env.OTP_EXPIRES_IN_MINUTES * 60 * 1000);

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: safeUserSelect,
    });

    events.emit(USER_VERIFICATION_REQUESTED, { email: body.email, name: updated.name, verifyUrl });

    return updated;
  }

  const updated = await prisma.user.update({
    where: { id },
    data: updateData,
    select: safeUserSelect,
  });

  return updated;
};

export const deleteUser = async (id: string) => {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw ApiError.notFound('User not found');

  await prisma.user.delete({ where: { id } });
};
