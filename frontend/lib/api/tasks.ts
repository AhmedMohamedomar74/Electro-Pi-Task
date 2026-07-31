import { apiFetch } from "./client";
import type { PaginationMeta, Task } from "@/types/api";

interface ListResult<T> {
  data: T;
  meta: PaginationMeta;
}

function emptyMeta(page: number, limit: number): PaginationMeta {
  return { page, limit, total: 0, totalPages: 0 };
}

export interface TaskFilters {
  projectId?: string;
  status?: string;
  priority?: string;
  assigneeId?: string;
}

export async function listTasks(
  filters: TaskFilters = {},
  page = 1,
  limit = 20
): Promise<ListResult<Task[]>> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const env = await apiFetch<Task[]>(`/tasks?${params.toString()}`);
  return {
    data: env.data ?? [],
    meta: env.meta ?? emptyMeta(page, limit),
  };
}

export async function listMyTasks(
  filters: TaskFilters = {},
  page = 1,
  limit = 20
): Promise<ListResult<Task[]>> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const env = await apiFetch<Task[]>(`/tasks/my?${params.toString()}`);
  return {
    data: env.data ?? [],
    meta: env.meta ?? emptyMeta(page, limit),
  };
}

export interface CreateTaskInput {
  projectId: string;
  title: string;
  description?: string;
  priority?: string;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const env = await apiFetch<Task>("/tasks", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!env.data) {
    throw new Error("Could not create the task.");
  }
  return env.data;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  priority?: string;
  dueDate?: string | null;
  assigneeId?: string | null;
}

export async function updateTask(id: string, input: UpdateTaskInput): Promise<Task> {
  const env = await apiFetch<Task>(`/tasks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  if (!env.data) {
    throw new Error("Could not update the task.");
  }
  return env.data;
}

export async function updateTaskStatus(id: string, status: string): Promise<Task> {
  const env = await apiFetch<Task>(`/tasks/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  if (!env.data) {
    throw new Error("Could not update the task status.");
  }
  return env.data;
}

export async function deleteTask(id: string): Promise<void> {
  await apiFetch(`/tasks/${id}`, { method: "DELETE" });
}
