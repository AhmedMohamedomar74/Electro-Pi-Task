import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { authenticate } from '../../middlewares/authenticate.js';
import * as authController from './auth.controller.js';
import {
  registerSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  loginSchema,
  refreshSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema,
  updateMeSchema,
} from './auth.validation.js';

const router = Router();

/**
 * @openapi
 * /api/v1/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new member
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string, example: John Doe }
 *               email: { type: string, format: email, example: john@example.com }
 *               password: { type: string, format: password, example: secret123 }
 *     responses:
 *       201:
 *         description: Registration successful, verification link emailed
 *       409:
 *         description: Email already registered
 */
router.post('/register', validate({ body: registerSchema }), authController.register);

/**
 * @openapi
 * /api/v1/auth/verify-email:
 *   post:
 *     tags: [Auth]
 *     summary: Verify email using link token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token]
 *             properties:
 *               token: { type: string, example: "a1b2c3d4...64hexchars" }
 *     responses:
 *       200:
 *         description: Email verified, access+refresh tokens returned
 *       400:
 *         description: Invalid or expired token
 */
router.post('/verify-email', validate({ body: verifyEmailSchema }), authController.verifyEmail);

/**
 * @openapi
 * /api/v1/auth/resend-verification:
 *   post:
 *     tags: [Auth]
 *     summary: Resend verification link
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Always returns generic message (no user enumeration)
 */
router.post('/resend-verification', validate({ body: resendVerificationSchema }), authController.resendVerification);

/**
 * @openapi
 * /api/v1/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login with email and password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, format: password }
 *     responses:
 *       200:
 *         description: Login successful, tokens returned
 *       401:
 *         description: Invalid credentials
 *       403:
 *         description: Email not verified
 */
router.post('/login', validate({ body: loginSchema }), authController.login);

/**
 * @openapi
 * /api/v1/auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Rotate refresh token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: New access+refresh tokens returned
 *       401:
 *         description: Invalid or expired refresh token
 */
router.post('/refresh', validate({ body: refreshSchema }), authController.refresh);

/**
 * @openapi
 * /api/v1/auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Logout (invalidate refresh token)
 *     security:
 *       - MemberAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       401:
 *         description: Missing or invalid token
 */
router.post('/logout', authenticate, authController.logout);

/**
 * @openapi
 * /api/v1/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current user profile
 *     security:
 *       - MemberAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *       401:
 *         description: Missing or invalid token
 */
router.get('/me', authenticate, authController.getMe);

/**
 * @openapi
 * /api/v1/auth/me:
 *   patch:
 *     tags: [Auth]
 *     summary: Update own profile (name and/or email)
 *     security:
 *       - MemberAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string, example: John Updated }
 *               email: { type: string, format: email, example: updated@example.com }
 *     responses:
 *       200:
 *         description: Profile updated
 *       401:
 *         description: Missing or invalid token
 *       409:
 *         description: Email already taken
 */
router.patch('/me', authenticate, validate({ body: updateMeSchema }), authController.updateMe);

/**
 * @openapi
 * /api/v1/auth/forgot-password:
 *   post:
 *     tags: [Auth]
 *     summary: Request password reset OTP
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Always returns generic message (no user enumeration)
 */
router.post('/forgot-password', validate({ body: forgotPasswordSchema }), authController.forgotPassword);

/**
 * @openapi
 * /api/v1/auth/verify-reset-otp:
 *   post:
 *     tags: [Auth]
 *     summary: Verify reset OTP and receive reset token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, otp]
 *             properties:
 *               email: { type: string, format: email }
 *               otp: { type: string, example: "123456" }
 *     responses:
 *       200:
 *         description: OTP verified, reset token returned
 *       400:
 *         description: Invalid or expired OTP
 */
router.post('/verify-reset-otp', validate({ body: verifyResetOtpSchema }), authController.verifyResetOtp);

/**
 * @openapi
 * /api/v1/auth/reset-password:
 *   post:
 *     tags: [Auth]
 *     summary: Reset password using reset token
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [resetToken, newPassword]
 *             properties:
 *               resetToken: { type: string }
 *               newPassword: { type: string, format: password, example: newSecret456 }
 *     responses:
 *       200:
 *         description: Password reset successfully, all sessions revoked
 *       400:
 *         description: Invalid or expired reset token
 */
router.post('/reset-password', validate({ body: resetPasswordSchema }), authController.resetPassword);

export { router as authRoutes };
