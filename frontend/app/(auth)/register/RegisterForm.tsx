"use client";

import { useState } from "react";
import Link from "next/link";
import { register, resendVerification } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import TextInput from "@/components/ui/TextInput";
import PasswordInput from "@/components/ui/PasswordInput";
import { Icon } from "@/components/ui/Icon";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export default function RegisterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = "Full name is required";
    if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "Enter a valid email address";
    if (password.length < 6) errors.password = "Password must be at least 6 characters";
    if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match";
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setLoading(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      setRegisteredEmail(email.trim());
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (registeredEmail) {
    return (
      <Card className="flex flex-col items-center py-10 text-center md:py-12">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <Icon name="clock" className="h-10 w-10 text-primary" />
        </div>
        <h2 className="mb-3 text-2xl font-semibold text-primary">Check your email</h2>
        <p className="mb-8 max-w-[320px] text-base text-on-surface-variant">
          We sent a verification link to{" "}
          <span className="font-bold text-foreground">{registeredEmail}</span>. Click it to
          activate your account.
        </p>
        {resendState === "sent" ? (
          <p className="text-sm font-semibold text-primary">Verification email sent!</p>
        ) : (
          <button
            type="button"
            onClick={() => {
              setResendState("sending");
              resendVerification(registeredEmail)
                .then(() => setResendState("sent"))
                .catch(() => setResendState("idle"));
            }}
            disabled={resendState === "sending"}
            className="text-sm font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-60"
          >
            {resendState === "sending" ? "Sending..." : "Resend verification email"}
          </button>
        )}
        <div className="mt-10 w-full border-t border-border pt-6">
          <p className="text-sm text-on-surface-variant">
            Didn&apos;t receive an email? Check your spam folder.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-block text-sm font-semibold text-primary hover:underline"
          >
            Back to Log In
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="md:p-8">
      <header className="mb-6">
        <h2 className="mb-1 text-xl font-semibold text-foreground">Create an account</h2>
        <p className="text-sm text-on-surface-variant">
          Streamline your team&apos;s workflow and hit every deadline.
        </p>
      </header>

      {formError && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
          <Icon name="alertTriangle" className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <p className="text-sm text-destructive">{formError}</p>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        <TextInput
          label="Full Name"
          name="name"
          autoComplete="name"
          placeholder="Enter your full name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.name}
          required
        />
        <TextInput
          label="Work Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="name@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          required
        />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="new-password"
          placeholder="Min. 6 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          required
        />
        <PasswordInput
          label="Confirm Password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={fieldErrors.confirmPassword}
          required
        />
        <Button type="submit" loading={loading} className="mt-2 w-full">
          Create Account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-on-surface-variant">
        Already have an account?{" "}
        <Link href="/login" className="ml-1 font-semibold text-primary hover:underline">
          Log In
        </Link>
      </p>
    </Card>
  );
}
