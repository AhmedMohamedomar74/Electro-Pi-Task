import { apiFetch } from "./client";
import type { AuthTokens, User } from "@/types/api";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export async function register(input: RegisterInput): Promise<{ id: string; email: string; name: string }> {
  const env = await apiFetch<{ id: string; email: string; name: string }>(
    "/auth/register",
    { method: "POST", body: JSON.stringify(input) },
    { auth: false }
  );
  return env.data;
}

export async function login(input: LoginInput): Promise<AuthTokens> {
  const env = await apiFetch<AuthTokens>(
    "/auth/login",
    { method: "POST", body: JSON.stringify(input) },
    { auth: false }
  );
  return env.data;
}

export async function verifyEmail(token: string): Promise<AuthTokens> {
  const env = await apiFetch<AuthTokens>(
    "/auth/verify-email",
    { method: "POST", body: JSON.stringify({ token }) },
    { auth: false }
  );
  return env.data;
}

export async function resendVerification(email: string): Promise<void> {
  await apiFetch<null>(
    "/auth/resend-verification",
    { method: "POST", body: JSON.stringify({ email }) },
    { auth: false }
  );
}

export async function refresh(): Promise<AuthTokens> {
  const env = await apiFetch<AuthTokens>(
    "/auth/refresh",
    { method: "POST", body: JSON.stringify({}) },
    { auth: false }
  );
  return env.data;
}

export async function me(): Promise<User> {
  const env = await apiFetch<User>("/auth/me");
  return env.data;
}

export async function logout(): Promise<void> {
  await apiFetch<null>("/auth/logout", { method: "POST" });
}

export async function updateMe(input: { name?: string; email?: string }): Promise<User> {
  const env = await apiFetch<User>("/auth/me", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return env.data;
}

export async function forgotPassword(email: string): Promise<void> {
  await apiFetch<null>(
    "/auth/forgot-password",
    { method: "POST", body: JSON.stringify({ email }) },
    { auth: false }
  );
}

export async function verifyResetOtp(input: {
  email: string;
  otp: string;
}): Promise<{ resetToken: string }> {
  const env = await apiFetch<{ resetToken: string }>(
    "/auth/verify-reset-otp",
    { method: "POST", body: JSON.stringify(input) },
    { auth: false }
  );
  return env.data;
}

export async function resetPassword(input: {
  resetToken: string;
  newPassword: string;
}): Promise<void> {
  await apiFetch<null>(
    "/auth/reset-password",
    { method: "POST", body: JSON.stringify(input) },
    { auth: false }
  );
}
