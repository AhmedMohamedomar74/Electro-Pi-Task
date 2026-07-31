"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { resendVerification } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import TextInput from "@/components/ui/TextInput";
import PasswordInput from "@/components/ui/PasswordInput";
import { Icon } from "@/components/ui/Icon";

export default function LoginForm() {
  const { session, login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [unverified, setUnverified] = useState(false);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (session) {
      router.replace("/projects");
    }
  }, [session, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUnverified(false);
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/projects");
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setUnverified(true);
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "Something went wrong. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendState("sending");
    try {
      await resendVerification(email.trim());
      setResendState("sent");
    } catch {
      setResendState("idle");
      setError("Could not resend the verification email. Please try again.");
    }
  };

  return (
    <Card className="md:p-8">
      {unverified && (
        <div className="mb-6 flex items-start gap-2 rounded-lg border border-accent/30 bg-accent/10 p-3">
          <Icon name="alertTriangle" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <div className="text-sm">
            <p className="text-foreground">Your email isn&apos;t verified yet.</p>
            {resendState === "sent" ? (
              <p className="mt-1 text-on-surface-variant">
                Verification email sent. Check your inbox.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => void handleResend()}
                disabled={resendState === "sending"}
                className="mt-1 font-semibold text-accent hover:underline disabled:opacity-60"
              >
                {resendState === "sending" ? "Sending..." : "Resend verification email"}
              </button>
            )}
          </div>
        </div>
      )}

      <header className="mb-6">
        <h2 className="mb-1 text-xl font-semibold text-foreground">Log in to Task Board</h2>
        <p className="text-sm text-on-surface-variant">
          Enter your workspace credentials to continue.
        </p>
      </header>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
          <Icon name="alertTriangle" className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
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
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Button type="submit" loading={loading} className="w-full">
          Log In
        </Button>
        <div className="text-center">
          <Link
            href="/forgot-password"
            className="text-sm font-semibold text-foreground hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-on-surface-variant">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="ml-1 font-semibold text-primary hover:underline">
          Register
        </Link>
      </p>
    </Card>
  );
}
