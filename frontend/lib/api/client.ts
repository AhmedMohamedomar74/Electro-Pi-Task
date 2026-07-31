import { clearAuth, getAuth, setAuth } from "@/lib/auth-store";
import type { ApiEnvelope, AuthTokens } from "@/types/api";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1";

export class ApiError extends Error {
  readonly status: number;
  readonly errors?: Record<string, unknown>;

  constructor(status: number, message: string, errors?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

interface ApiFetchOptions {
  auth?: boolean;
}

function buildHeaders(auth: boolean, init: RequestInit): Headers {
  const headers = new Headers(init.headers);
  if (init.body != null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const session = getAuth();
    if (session?.accessToken) {
      headers.set("Authorization", `${session.scheme} ${session.accessToken}`);
    }
  }
  return headers;
}

async function parseEnvelope<T>(res: Response): Promise<ApiEnvelope<T>> {
  let envelope: ApiEnvelope<T> | null = null;
  try {
    envelope = (await res.json()) as ApiEnvelope<T>;
  } catch {
    // Empty or non-JSON body.
  }
  if (!res.ok) {
    throw new ApiError(
      res.status,
      envelope?.message ?? `Request failed (${res.status})`,
      envelope?.errors
    );
  }
  if (!envelope) {
    return { success: true, message: "", data: null as unknown as T };
  }
  return envelope;
}

let refreshPromise: Promise<boolean> | null = null;

export function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function doRefresh(): Promise<boolean> {
  const session = getAuth();
  if (!session?.refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    const env = await parseEnvelope<AuthTokens>(res);
    if (!env.data?.accessToken || !env.data?.refreshToken || !env.data?.scheme) {
      return false;
    }
    setAuth(env.data);
    return true;
  } catch {
    return false;
  }
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  options: ApiFetchOptions = {}
): Promise<ApiEnvelope<T>> {
  const { auth = true } = options;

  const attempt = () =>
    fetch(`${API_BASE_URL}${path}`, { ...init, headers: buildHeaders(auth, init) }).then(
      (res) => parseEnvelope<T>(res)
    );

  try {
    return await attempt();
  } catch (error) {
    if (auth && error instanceof ApiError && error.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed) {
        return attempt();
      }
      clearAuth();
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
    throw error;
  }
}
