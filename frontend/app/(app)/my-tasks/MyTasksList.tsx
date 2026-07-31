"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { listProjects } from "@/lib/api/projects";
import { listMyTasks, updateTaskStatus } from "@/lib/api/tasks";
import type { PaginationMeta, Project, Task, TaskPriority, TaskStatus } from "@/types/api";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/types/api";
import EmptyState from "@/components/ui/EmptyState";
import ErrorBanner from "@/components/ui/ErrorBanner";
import LoadingSkeleton from "@/components/ui/LoadingSkeleton";
import Pagination from "@/components/ui/Pagination";
import PriorityBadge from "@/components/ui/PriorityBadge";
import { Icon } from "@/components/ui/Icon";
import { formatDate } from "@/lib/format";

const selectClass =
  "rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm font-semibold text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

const LIMIT = 20;

export default function MyTasksList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<{ projectId: string; status: string; priority: string }>(
    { projectId: "", status: "", priority: "" }
  );

  useEffect(() => {
    let cancelled = false;
    listProjects(1, 100)
      .then((res) => {
        if (!cancelled) setProjects(res.data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listMyTasks(
        {
          projectId: filters.projectId || undefined,
          status: filters.status || undefined,
          priority: filters.priority || undefined,
        },
        page,
        LIMIT
      );
      setTasks(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load your tasks.");
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const projectNames = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects]
  );

  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    setError(null);
    try {
      const updated = await updateTaskStatus(task.id, status);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update the task status.");
    }
  };

  const resetPage = (patch: Partial<typeof filters>) => {
    setPage(1);
    setFilters((f) => ({ ...f, ...patch }));
  };

  return (
    <div className="p-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2">
          <Icon name="filter" className="h-4 w-4 text-outline" />
          <span className="sr-only">Project filter</span>
          <select
            value={filters.projectId}
            onChange={(e) => resetPage({ projectId: e.target.value })}
            className={selectClass}
            aria-label="Filter by project"
          >
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <select
          value={filters.status}
          onChange={(e) => resetPage({ status: e.target.value })}
          className={selectClass}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
        <select
          value={filters.priority}
          onChange={(e) => resetPage({ priority: e.target.value })}
          className={selectClass}
          aria-label="Filter by priority"
        >
          <option value="">All priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p.charAt(0) + p.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={() => void load()} />
        </div>
      )}

      {loading && tasks.length === 0 && <LoadingSkeleton variant="row" count={5} />}

      {!loading && !error && tasks.length === 0 && (
        <EmptyState
          icon="listChecks"
          title="No tasks assigned to you"
          description={
            filters.projectId || filters.status || filters.priority
              ? "Try clearing some filters."
              : "Tasks assigned to you across all projects will appear here."
          }
        />
      )}

      {!loading && tasks.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface">
          <div className="hidden border-b border-outline-variant bg-surface-low/60 px-5 py-3 text-xs font-bold uppercase tracking-wide text-on-surface-variant sm:grid sm:grid-cols-[1fr_1.4fr_1.1fr_0.8fr_1fr] sm:gap-4">
            <span>Title</span>
            <span>Project</span>
            <span>Status</span>
            <span>Priority</span>
            <span>Due date</span>
          </div>
          <ul className="divide-y divide-outline-variant/50">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-[1fr_1.4fr_1.1fr_0.8fr_1fr] sm:items-center sm:gap-4"
              >
                <div className="min-w-0">
                  <Link
                    href={`/projects/${task.projectId}`}
                    className="font-semibold text-on-surface hover:text-primary"
                  >
                    {task.title}
                  </Link>
                </div>
                <div className="flex min-w-0 items-center gap-2 sm:block">
                  <span className="w-16 shrink-0 text-xs font-semibold uppercase text-on-surface-variant sm:hidden">
                    Project
                  </span>
                  <span className="truncate text-sm text-on-surface-variant">
                    {projectNames.get(task.projectId) ?? "—"}
                  </span>
                </div>
                <div className="flex min-w-0 items-center gap-2 sm:block">
                  <span className="w-16 shrink-0 text-xs font-semibold uppercase text-on-surface-variant sm:hidden">
                    Status
                  </span>
                  <select
                    value={task.status}
                    onChange={(e) => void handleStatusChange(task, e.target.value as TaskStatus)}
                    className="rounded-md border border-outline-variant bg-surface px-2 py-1 text-xs font-bold text-on-surface focus:border-primary focus:outline-none"
                    aria-label={`Change status for ${task.title}`}
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-xs font-semibold uppercase text-on-surface-variant sm:hidden">
                    Priority
                  </span>
                  <PriorityBadge priority={task.priority as TaskPriority} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-16 shrink-0 text-xs font-semibold uppercase text-on-surface-variant sm:hidden">
                    Due
                  </span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant">
                    {task.dueDate ? (
                      <>
                        <Icon name="calendar" className="h-3.5 w-3.5 text-outline" />
                        {formatDate(task.dueDate)}
                      </>
                    ) : (
                      <span className="text-outline">No due date</span>
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {meta && (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          onChange={setPage}
        />
      )}
    </div>
  );
}
