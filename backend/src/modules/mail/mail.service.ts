import { transporter } from '../../config/mailer.js';
import { env } from '../../config/env.js';
import { events, USER_VERIFICATION_REQUESTED, USER_PASSWORD_RESET_REQUESTED } from '../../lib/events.js';
import { logger } from '../../config/logger.js';

const sendVerificationEmail = async (email: string, name: string, verifyUrl: string): Promise<void> => {
  try {
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: email,
      subject: 'Verify your email',
      html: `<p>Hi ${name},</p><p>Click the link below to verify your email:</p><p><a href="${verifyUrl}">Verify your email</a></p><p>This link expires in ${env.OTP_EXPIRES_IN_MINUTES} minutes.</p>`,
    });
  } catch (err) {
    logger.error({ err, email }, 'Failed to send verification email');
  }
};

const sendPasswordResetEmail = async (email: string, name: string, otp: string): Promise<void> => {
  try {
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: email,
      subject: 'Reset your password',
      html: `<p>Hi ${name},</p><p>Your password reset code is: <strong>${otp}</strong></p><p>It expires in ${env.OTP_EXPIRES_IN_MINUTES} minutes.</p>`,
    });
  } catch (err) {
    logger.error({ err, email }, 'Failed to send password reset email');
  }
};

export const registerMailListeners = (): void => {
  events.on(USER_VERIFICATION_REQUESTED, ({ email, name, verifyUrl }) => {
    sendVerificationEmail(email, name, verifyUrl);
  });
  events.on(USER_PASSWORD_RESET_REQUESTED, ({ email, name, otp }) => {
    sendPasswordResetEmail(email, name, otp);
  });
  logger.info('Mail listeners registered');
};
