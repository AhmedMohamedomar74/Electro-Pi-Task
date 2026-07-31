import { apiFetch } from "./client";
import type { PaginationMeta, Role, User } from "@/types/api";

export async function listUsers(
  page = 1,
  limit = 20
): Promise<{ data: User[]; meta: PaginationMeta }> {
  const env = await apiFetch<User[]>(`/users?page=${page}&limit=${limit}`);
  return {
    data: env.data ?? [],
    meta: env.meta ?? { page, limit, total: 0, totalPages: 0 },
  };
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
}): Promise<User> {
  const env = await apiFetch<User>("/users", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!env.data) {
    throw new Error("Could not create the user.");
  }
  return env.data;
}

export async function updateUser(
  id: string,
  input: { name?: string; email?: string; role?: Role }
): Promise<User> {
  const env = await apiFetch<User>(`/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  if (!env.data) {
    throw new Error("Could not update the user.");
  }
  return env.data;
}

export async function deleteUser(id: string): Promise<void> {
  await apiFetch(`/users/${id}`, { method: "DELETE" });
}
