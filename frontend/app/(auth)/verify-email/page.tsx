"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { me, resendVerification, verifyEmail } from "@/lib/api/auth";
import { setAuth, setAuthUser } from "@/lib/auth-store";
import { ApiError } from "@/lib/api/client";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const email = searchParams.get("email");

  const [state, setState] = useState<"verifying" | "success" | "error">("verifying");
  const [message, setMessage] = useState("");
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    if (!token) {
      ran.current = true;
      setState("error");
      setMessage("Missing verification token.");
      return;
    }
    ran.current = true;
    verifyEmail(token)
      .then(async (tokens) => {
        setAuth(tokens);
        try {
          const user = await me();
          setAuthUser(user);
        } catch {
          // Profile refresh is best-effort here.
        }
        setState("success");
        window.setTimeout(() => router.replace("/projects"), 1800);
      })
      .catch((err) => {
        setState("error");
        setMessage(
          err instanceof ApiError ? err.message : "Could not verify your email."
        );
      });
  }, [token, router]);

  const handleResend = async () => {
    if (!email) return;
    setResendState("sending");
    try {
      await resendVerification(email);
      setResendState("sent");
    } catch {
      setResendState("idle");
    }
  };

  return (
    <Card className="flex flex-col items-center py-10 text-center md:py-12">
      {state === "verifying" && (
        <>
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Icon name="clock" className="h-10 w-10 animate-spin text-primary [animation-duration:1.5s]" />
          </div>
          <h2 className="mb-3 text-2xl font-semibold text-primary">Verifying your email</h2>
          <p className="max-w-[320px] text-base text-on-surface-variant">
            {email ? (
              <>
                Verifying{" "}
                <span className="font-bold text-foreground">{email}</span>...
              </>
            ) : (
              "Please wait a moment."
            )}
          </p>
        </>
      )}

      {state === "success" && (
        <>
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Icon name="check" className="h-10 w-10 text-primary" />
          </div>
          <h2 className="mb-3 text-2xl font-semibold text-primary">Email verified!</h2>
          <p className="max-w-[320px] text-base text-on-surface-variant">
            Your account is active. Taking you to your projects...
          </p>
        </>
      )}

      {state === "error" && (
        <>
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
            <Icon name="alertTriangle" className="h-10 w-10 text-destructive" />
          </div>
          <h2 className="mb-3 text-2xl font-semibold text-foreground">
            Couldn&apos;t verify your email
          </h2>
          <p className="mb-8 max-w-[320px] text-base text-on-surface-variant">{message}</p>
          {email && (
            <div className="flex flex-col gap-3">
              {resendState === "sent" ? (
                <p className="text-sm font-semibold text-primary">
                  Verification email sent. Check your inbox.
                </p>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => void handleResend()}
                  disabled={resendState === "sending"}
                >
                  {resendState === "sending" ? "Sending..." : "Resend verification email"}
                </Button>
              )}
              <Button variant="secondary" onClick={() => router.replace("/login")}>
                Back to Log In
              </Button>
            </div>
          )}
        </>
      )}

      <div className="mt-10 w-full border-t border-border pt-6">
        <Link
          href="/login"
          className="inline-block text-sm font-semibold text-primary hover:underline"
        >
          Back to Log In
        </Link>
      </div>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <Card className="flex flex-col items-center py-10 text-center md:py-12">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
            <Icon name="clock" className="h-10 w-10 animate-spin text-primary" />
          </div>
          <h2 className="text-2xl font-semibold text-primary">Verifying your email</h2>
        </Card>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
