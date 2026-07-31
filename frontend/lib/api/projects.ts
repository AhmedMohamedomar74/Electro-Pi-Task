import { apiFetch } from "./client";
import type { PaginationMeta, Project, ProjectMember } from "@/types/api";

interface ListResult<T> {
  data: T;
  meta: PaginationMeta;
}

function emptyMeta(page: number, limit: number): PaginationMeta {
  return { page, limit, total: 0, totalPages: 0 };
}

export async function listProjects(
  page = 1,
  limit = 20
): Promise<ListResult<Project[]>> {
  const env = await apiFetch<Project[]>(`/projects?page=${page}&limit=${limit}`);
  return {
    data: env.data ?? [],
    meta: env.meta ?? emptyMeta(page, limit),
  };
}

export async function getProject(id: string): Promise<Project> {
  const env = await apiFetch<Project>(`/projects/${id}`);
  if (!env.data) {
    throw new Error("Project not found.");
  }
  return env.data;
}

export async function createProject(input: {
  name: string;
  description?: string;
}): Promise<Project> {
  const env = await apiFetch<Project>("/projects", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!env.data) {
    throw new Error("Could not create the project.");
  }
  return env.data;
}

export async function updateProject(
  id: string,
  input: { name?: string; description?: string }
): Promise<Project> {
  const env = await apiFetch<Project>(`/projects/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  if (!env.data) {
    throw new Error("Could not update the project.");
  }
  return env.data;
}

export async function deleteProject(id: string): Promise<void> {
  await apiFetch(`/projects/${id}`, { method: "DELETE" });
}

export async function addProjectMember(
  projectId: string,
  userId: string
): Promise<ProjectMember> {
  const env = await apiFetch<ProjectMember>(`/projects/${projectId}/members`, {
    method: "POST",
    body: JSON.stringify({ userId }),
  });
  if (!env.data) {
    throw new Error("Could not add the member.");
  }
  return env.data;
}

export async function removeProjectMember(
  projectId: string,
  userId: string
): Promise<void> {
  await apiFetch(`/projects/${projectId}/members/${userId}`, { method: "DELETE" });
}
