import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';
import { signAccessToken } from '../../config/jwt.js';
import { sha256 } from '../../utils/hash.js';
import { generateOtp, generateOpaqueToken } from '../../utils/otp.js';
import { hashPassword, comparePassword } from '../../utils/password.js';
import { events, USER_VERIFICATION_REQUESTED, USER_PASSWORD_RESET_REQUESTED } from '../../lib/events.js';
import { ApiError } from '../../utils/ApiError.js';

export const registerUser = async (body: { name: string; email: string; password: string }) => {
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
      role: 'MEMBER',
      isVerified: false,
      verificationTokenHash: tokenHash,
      verificationTokenExpiresAt: new Date(Date.now() + env.OTP_EXPIRES_IN_MINUTES * 60 * 1000),
    },
  });

  events.emit(USER_VERIFICATION_REQUESTED, { email: user.email, name: user.name, verifyUrl });

  return { id: user.id, email: user.email, name: user.name };
};

export const verifyEmail = async (body: { token: string }) => {
  const tokenHash = sha256(body.token);
  const user = await prisma.user.findFirst({
    where: { verificationTokenHash: tokenHash },
  });
  if (!user) throw ApiError.badRequest('Invalid verification token');
  if (user.isVerified) throw ApiError.badRequest('Email already verified');
  if (!user.verificationTokenExpiresAt || user.verificationTokenExpiresAt < new Date()) {
    throw ApiError.badRequest('Verification token expired');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      isVerified: true,
      verificationTokenHash: null,
      verificationTokenExpiresAt: null,
    },
  });

  const accessToken = signAccessToken({ id: user.id, role: user.role, email: user.email });
  const refreshToken = generateOpaqueToken();
  const refreshTokenHash = sha256(refreshToken);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      refreshTokenHash,
      refreshTokenExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken, scheme: user.role };
};

export const resendVerification = async (body: { email: string }) => {
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (user && !user.isVerified) {
    const token = generateOpaqueToken();
    const tokenHash = sha256(token);
    const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${token}&email=${encodeURIComponent(user.email)}`;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        verificationTokenHash: tokenHash,
        verificationTokenExpiresAt: new Date(Date.now() + env.OTP_EXPIRES_IN_MINUTES * 60 * 1000),
      },
    });
    events.emit(USER_VERIFICATION_REQUESTED, { email: user.email, name: user.name, verifyUrl });
  }
};

export const login = async (body: { email: string; password: string }) => {
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const valid = await comparePassword(body.password, user.hashedPassword);
  if (!valid) throw ApiError.unauthorized('Invalid email or password');

  if (!user.isVerified) throw ApiError.forbidden('Email not verified');

  const accessToken = signAccessToken({ id: user.id, role: user.role, email: user.email });
  const refreshToken = generateOpaqueToken();
  const refreshTokenHash = sha256(refreshToken);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      refreshTokenHash,
      refreshTokenExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken, scheme: user.role };
};

export const refresh = async (body: { refreshToken: string }) => {
  const refreshTokenHash = sha256(body.refreshToken);
  const user = await prisma.user.findFirst({
    where: { refreshTokenHash },
  });
  if (!user) throw ApiError.unauthorized('Invalid refresh token');
  if (!user.refreshTokenExpiresAt || user.refreshTokenExpiresAt < new Date()) {
    throw ApiError.unauthorized('Refresh token expired');
  }

  const newAccessToken = signAccessToken({ id: user.id, role: user.role, email: user.email });
  const newRefreshToken = generateOpaqueToken();
  const newRefreshTokenHash = sha256(newRefreshToken);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      refreshTokenHash: newRefreshTokenHash,
      refreshTokenExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken, scheme: user.role };
};

export const logout = async (userId: string) => {
  await prisma.user.update({
    where: { id: userId },
    data: {
      refreshTokenHash: null,
      refreshTokenExpiresAt: null,
    },
  });
};

export const getMe = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('User not found');
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    createdAt: user.createdAt,
  };
};

export const updateMe = async (
  userId: string,
  body: { name?: string; email?: string },
) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('User not found');

  const updateData: Record<string, unknown> = {};

  if (body.name !== undefined) {
    updateData.name = body.name;
  }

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
      where: { id: userId },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, isVerified: true, createdAt: true },
    });

    events.emit(USER_VERIFICATION_REQUESTED, { email: body.email, name: updated.name, verifyUrl });

    return updated;
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: { id: true, name: true, email: true, role: true, isVerified: true, createdAt: true },
  });

  return updated;
};

export const forgotPassword = async (body: { email: string }) => {
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (user) {
    const otp = generateOtp();
    const otpHash = sha256(otp);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetOtpHash: otpHash,
        resetOtpExpiresAt: new Date(Date.now() + env.OTP_EXPIRES_IN_MINUTES * 60 * 1000),
      },
    });
    events.emit(USER_PASSWORD_RESET_REQUESTED, { email: user.email, name: user.name, otp });
  }
};

export const verifyResetOtp = async (body: { email: string; otp: string }) => {
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  if (!user) throw ApiError.badRequest('Invalid verification code');

  const otpHash = sha256(body.otp);
  if (otpHash !== user.resetOtpHash) throw ApiError.badRequest('Invalid verification code');
  if (!user.resetOtpExpiresAt || user.resetOtpExpiresAt < new Date()) {
    throw ApiError.badRequest('Verification code expired');
  }

  const resetToken = generateOpaqueToken();
  const resetTokenHash = sha256(resetToken);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetOtpHash: null,
      resetOtpExpiresAt: null,
      resetTokenHash,
      resetTokenExpiresAt: new Date(Date.now() + env.RESET_TOKEN_EXPIRES_IN_MINUTES * 60 * 1000),
    },
  });

  return { resetToken };
};

export const resetPassword = async (body: { resetToken: string; newPassword: string }) => {
  const resetTokenHash = sha256(body.resetToken);
  const user = await prisma.user.findFirst({
    where: { resetTokenHash },
  });
  if (!user) throw ApiError.badRequest('Invalid reset token');
  if (!user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
    throw ApiError.badRequest('Reset token expired');
  }

  const hashedPassword = await hashPassword(body.newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      hashedPassword,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      refreshTokenHash: null,
      refreshTokenExpiresAt: null,
    },
  });
};
