import type { AuthTokens, User } from "@/types/api";

const STORAGE_KEY = "taskboard.auth";
export const AUTH_CHANGED_EVENT = "taskboard:auth-changed";

function emitAuthChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
}

export interface StoredAuth extends AuthTokens {
  user: User | null;
}

export function getAuth(): StoredAuth | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (!parsed?.accessToken || !parsed?.refreshToken || !parsed?.scheme) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setAuth(session: AuthTokens, user?: User | null): void {
  if (typeof window === "undefined") return;
  const prev = getAuth();
  const nextUser = user !== undefined ? user : (prev?.user ?? null);
  const stored: StoredAuth = { ...session, user: nextUser };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  emitAuthChanged();
}

export function setAuthUser(user: User): void {
  if (typeof window === "undefined") return;
  const prev = getAuth();
  if (!prev) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...prev, user }));
  emitAuthChanged();
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  emitAuthChanged();
}
