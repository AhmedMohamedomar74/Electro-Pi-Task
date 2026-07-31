"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { forgotPassword, resetPassword, verifyResetOtp } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import TextInput from "@/components/ui/TextInput";
import PasswordInput from "@/components/ui/PasswordInput";
import OtpInput from "@/components/ui/OtpInput";
import { Icon } from "@/components/ui/Icon";

type Step = "request" | "otp" | "reset" | "done";

export default function ForgotPasswordFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const requestCode = async () => {
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setStep("otp");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async () => {
    setError(null);
    if (otp.length !== 6) {
      setError("Enter the 6-digit code.");
      return;
    }
    setLoading(true);
    try {
      const res = await verifyResetOtp({ email: email.trim(), otp });
      setResetToken(res.resetToken);
      setStep("reset");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid code. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    setError(null);
    setResending(true);
    try {
      await forgotPassword(email.trim());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not resend the code.");
    } finally {
      setResending(false);
    }
  };

  const submitNewPassword = async () => {
    setError(null);
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await resetPassword({ resetToken, newPassword });
      setStep("done");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (step === "done") {
    return (
      <Card className="flex flex-col items-center py-10 text-center md:py-12">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <Icon name="check" className="h-10 w-10 text-primary" />
        </div>
        <h2 className="mb-3 text-2xl font-semibold text-foreground">Password reset</h2>
        <p className="mb-8 max-w-[320px] text-base text-on-surface-variant">
          You can now log in with your new password.
        </p>
        <Button onClick={() => router.replace("/login")}>Back to Log In</Button>
      </Card>
    );
  }

  return (
    <Card className="md:p-8">
      {step === "request" && (
        <>
          <header className="mb-6">
            <h2 className="mb-1 text-xl font-semibold text-foreground">Reset your password</h2>
            <p className="text-sm text-on-surface-variant">
              Enter your email address and we&apos;ll send you a code to reset your password.
            </p>
          </header>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
              <Icon name="alertTriangle" className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void requestCode();
            }}
            className="flex flex-col gap-5"
          >
            <TextInput
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" loading={loading} className="w-full">
              Send reset code
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
              Back to Login
            </Link>
          </div>
        </>
      )}

      {step === "otp" && (
        <>
          <header className="mb-6">
            <h2 className="mb-1 text-xl font-semibold text-foreground">Enter the code</h2>
            <p className="text-sm text-on-surface-variant">
              We sent a 6-digit code to{" "}
              <span className="font-semibold text-foreground">{email}</span>.
            </p>
          </header>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
              <Icon name="alertTriangle" className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void verifyCode();
            }}
            className="flex flex-col gap-6"
          >
            <OtpInput value={otp} onChange={setOtp} disabled={loading} />
            <Button type="submit" loading={loading} className="w-full">
              Verify code
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-on-surface-variant">
            Didn&apos;t get a code?{" "}
            <button
              type="button"
              onClick={() => void resendCode()}
              disabled={resending}
              className="font-semibold text-primary hover:underline disabled:opacity-60"
            >
              {resending ? "Sending..." : "Resend"}
            </button>
          </p>

          <div className="mt-4 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-sm font-semibold text-on-surface-variant hover:text-primary"
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
              Back to login
            </Link>
          </div>
        </>
      )}

      {step === "reset" && (
        <>
          <header className="mb-6">
            <h2 className="mb-1 text-xl font-semibold text-foreground">Set a new password</h2>
            <p className="text-sm text-on-surface-variant">Minimum 6 characters.</p>
          </header>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
              <Icon name="alertTriangle" className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitNewPassword();
            }}
            className="flex flex-col gap-4"
          >
            <PasswordInput
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <PasswordInput
              label="Confirm password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <Button type="submit" loading={loading} className="mt-2 w-full">
              Reset password
            </Button>
          </form>

          <div className="mt-6 border-t border-border pt-4 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
              Back to Login
            </Link>
          </div>
        </>
      )}
    </Card>
  );
}
