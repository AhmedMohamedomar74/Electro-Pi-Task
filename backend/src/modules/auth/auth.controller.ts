import type { Request, Response } from 'express';
import { catchAsync } from '../../utils/catchAsync.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as authService from './auth.service.js';

export const register = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.registerUser(req.body);
  sendSuccess(res, 201, result, 'Registration successful. Check your email for verification link.');
});

export const verifyEmail = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.verifyEmail(req.body);
  sendSuccess(res, 200, result, 'Email verified successfully');
});

export const resendVerification = catchAsync(async (req: Request, res: Response) => {
  await authService.resendVerification(req.body);
  sendSuccess(res, 200, null, 'If the email exists, a verification link has been sent');
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.login(req.body);
  sendSuccess(res, 200, result, 'Login successful');
});

export const refresh = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.refresh(req.body);
  sendSuccess(res, 200, result, 'Token refreshed');
});

export const logout = catchAsync(async (req: Request, res: Response) => {
  await authService.logout(req.user!.id);
  sendSuccess(res, 200, null, 'Logged out successfully');
});

export const getMe = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.getMe(req.user!.id);
  sendSuccess(res, 200, result);
});

export const updateMe = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.updateMe(req.user!.id, req.body);
  sendSuccess(res, 200, result, 'Profile updated');
});

export const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  await authService.forgotPassword(req.body);
  sendSuccess(res, 200, null, 'If the email exists, a reset code has been sent');
});

export const verifyResetOtp = catchAsync(async (req: Request, res: Response) => {
  const result = await authService.verifyResetOtp(req.body);
  sendSuccess(res, 200, result, 'OTP verified');
});

export const resetPassword = catchAsync(async (req: Request, res: Response) => {
  await authService.resetPassword(req.body);
  sendSuccess(res, 200, null, 'Password reset successfully');
});
