"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function RootRedirect() {
  const { initialized, session } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!initialized) return;
    router.replace(session ? "/projects" : "/login");
  }, [initialized, session, router]);

  return null;
}
