"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import * as authApi from "@/lib/api/auth";
import { clearAuth, getAuth, setAuth, setAuthUser, AUTH_CHANGED_EVENT, type StoredAuth } from "@/lib/auth-store";
import type { User } from "@/types/api";

interface AuthContextValue {
  initialized: boolean;
  session: StoredAuth | null;
  user: User | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredAuth | null>(null);
  const [initialized, setInitialized] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setSession(getAuth());
    setInitialized(true);
  }, []);

  useEffect(() => {
    const sync = () => {
      setSession(getAuth());
      setInitialized(true);
    };
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getAuth()) return null;
    try {
      const user = await authApi.me();
      setAuthUser(user);
      setSession(getAuth());
      return user;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!initialized || !session) return;
    if (!session.user) {
      void refreshUser();
    }
  }, [initialized, session, refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await authApi.login({ email, password });
    setAuth(tokens);
    const user = await authApi.me();
    setAuth(tokens, user);
    setSession(getAuth());
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Token may already be invalid.
    }
    clearAuth();
    setSession(null);
    router.replace("/login");
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      initialized,
      session,
      user: session?.user ?? null,
      isAdmin: session?.user?.role === "ADMIN",
      login,
      logout,
      refreshUser,
    }),
    [initialized, session, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
