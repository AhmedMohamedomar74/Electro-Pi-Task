"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useActionSlot } from "@/components/ui/action-slot";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api/client";
import { getProject, removeProjectMember } from "@/lib/api/projects";
import { listTasks, updateTaskStatus } from "@/lib/api/tasks";
import type { Project, Task, TaskPriority, TaskStatus } from "@/types/api";
import { TASK_PRIORITIES } from "@/types/api";
import AvatarGroup from "@/components/ui/AvatarGroup";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import ErrorBanner from "@/components/ui/ErrorBanner";
import LoadingSkeleton from "@/components/ui/LoadingSkeleton";
import Modal from "@/components/ui/Modal";
import { Icon } from "@/components/ui/Icon";
import ProjectBoard from "./ProjectBoard";
import TaskDetailPanel from "./TaskDetailPanel";
import TaskFormModal from "./TaskFormModal";
import AddMemberModal from "./AddMemberModal";

const selectClass =
  "rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm font-semibold text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

interface ProjectDetailProps {
  projectId: string;
}

export default function ProjectDetail({ projectId }: ProjectDetailProps) {
  const { user } = useAuth();
  const { setAction } = useActionSlot();
  const isAdmin = user?.role === "ADMIN";

  const [project, setProject] = useState<Project | null>(null);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const [filters, setFilters] = useState<{ priority: string; assigneeId: string }>({
    priority: "",
    assigneeId: "",
  });
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [modal, setModal] = useState<"new-task" | "add-member" | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setProject(null);
    setProjectError(null);
    getProject(projectId)
      .then((p) => {
        if (!cancelled) setProject(p);
      })
      .catch((err) => {
        if (!cancelled) {
          setProjectError(
            err instanceof ApiError && err.status === 404
              ? "NOT_FOUND"
              : err instanceof ApiError
                ? err.message
                : "Could not load this project."
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const loadTasks = useCallback(async () => {
    setTasksLoading(true);
    setTasksError(null);
    try {
      const params: Record<string, string> = {};
      if (filters.priority) params.priority = filters.priority;
      if (filters.assigneeId) params.assigneeId = filters.assigneeId;
      const res = await listTasks({ projectId, ...params }, 1, 100);
      setTasks(res.data);
    } catch (err) {
      setTasksError(err instanceof ApiError ? err.message : "Could not load tasks.");
    } finally {
      setTasksLoading(false);
    }
  }, [projectId, filters]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    if (project) {
      setAction(
        <Button onClick={() => setModal("new-task")} className="px-4 py-2">
          <Icon name="plus" className="h-4 w-4" />
          New Task
        </Button>
      );
    }
    return () => setAction(null);
  }, [project, setAction]);

  const canEditTask = (task: Task) => isAdmin || task.creatorId === user?.id;
  const canChangeStatus = (task: Task) =>
    isAdmin || task.creatorId === user?.id || task.assigneeId === user?.id;

  const handleTaskCreated = () => {
    setModal(null);
    void loadTasks();
  };

  const handleTaskUpdated = (updated: Task) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    setSelectedTask(updated);
    setModal(null);
  };

  const handleTaskDeleted = () => {
    setTasks((prev) => prev.filter((t) => t.id !== selectedTask?.id));
    setSelectedTask(null);
  };

  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    setMutationError(null);
    try {
      const updated = await updateTaskStatus(task.id, status);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTask((prev) => (prev?.id === updated.id ? updated : prev));
    } catch (err) {
      setMutationError(
        err instanceof ApiError ? err.message : "Could not update the task status."
      );
    }
  };

  const handleMemberAdded = (project: Project) => {
    setProject(project);
    setModal(null);
  };

  const handleMemberRemoved = async (userId: string) => {
    if (!project) return;
    setMutationError(null);
    try {
      await removeProjectMember(project.id, userId);
      setProject({ ...project, members: project.members.filter((m) => m.userId !== userId) });
      if (filters.assigneeId === userId) {
        setFilters((f) => ({ ...f, assigneeId: "" }));
      } else {
        void loadTasks();
      }
    } catch (err) {
      setMutationError(err instanceof ApiError ? err.message : "Could not remove the member.");
    }
  };

  if (projectError === "NOT_FOUND") {
    return (
      <EmptyState
        icon="alertTriangle"
        title="Not found"
        description="This project doesn't exist or you don't have access to it."
        action={
          <Link href="/projects">
            <Button>Back to Projects</Button>
          </Link>
        }
      />
    );
  }

  if (projectError && !project) {
    return (
      <div className="p-6">
        <ErrorBanner message={projectError} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6">
        <LoadingSkeleton variant="column" count={3} />
      </div>
    );
  }

  const members = project.members.map((m) => m.user);

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-outline-variant bg-surface px-6 py-5">
        <h2 className="text-2xl font-bold text-on-surface">{project.name}</h2>
        <p className="mt-1 text-sm text-on-surface-variant">
          {project.description || "No description"}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <AvatarGroup users={members} max={6} />
          <span className="text-sm font-semibold text-outline">
            {project.members.length} {project.members.length === 1 ? "member" : "members"}
          </span>
          {isAdmin && (
            <Button
              variant="secondary"
              className="px-3 py-1.5"
              onClick={() => setModal("add-member")}
            >
              <Icon name="plus" className="h-4 w-4" />
              Add member
            </Button>
          )}
        </div>
        {isAdmin && project.members.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {project.members.map((m) => (
              <span
                key={m.userId}
                className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-low/60 py-1 pl-1.5 pr-1 text-xs font-semibold text-on-surface"
              >
                <Avatar name={m.user.name} className="h-5 w-5 text-[9px]" />
                {m.user.name}
                <button
                  type="button"
                  aria-label={`Remove ${m.user.name}`}
                  onClick={() => void handleMemberRemoved(m.userId)}
                  className="rounded p-0.5 text-outline transition-colors hover:bg-surface-low hover:text-destructive"
                >
                  <Icon name="close" className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-3 border-b border-outline-variant/60 bg-surface px-6 py-3">
        <label className="flex items-center gap-2">
          <Icon name="filter" className="h-4 w-4 text-outline" />
          <span className="sr-only">Priority filter</span>
          <select
            value={filters.priority}
            onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value }))}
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
        </label>
        <label className="flex items-center gap-2">
          <Icon name="users" className="h-4 w-4 text-outline" />
          <span className="sr-only">Assignee filter</span>
          <select
            value={filters.assigneeId}
            onChange={(e) => setFilters((f) => ({ ...f, assigneeId: e.target.value }))}
            className={selectClass}
            aria-label="Filter by assignee"
          >
            <option value="">All members</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <span className="ml-auto text-sm font-semibold text-outline">
          {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
        </span>
      </div>

      {mutationError && (
        <div className="px-6 pt-4">
          <ErrorBanner message={mutationError} onRetry={() => setMutationError(null)} />
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto p-6">
        {tasksLoading && tasks.length === 0 && (
          <LoadingSkeleton variant="card" count={3} />
        )}
        {tasksError && tasks.length === 0 && (
          <ErrorBanner message={tasksError} onRetry={() => void loadTasks()} />
        )}
        {!tasksLoading && !tasksError && (
          <ProjectBoard
            tasks={tasks}
            me={user}
            isAdmin={isAdmin}
            onSelectTask={setSelectedTask}
            onCreateTask={() => setModal("new-task")}
            onStatusChange={(task, status) => void handleStatusChange(task, status)}
          />
        )}
      </div>

      {selectedTask && (
        <TaskDetailPanel
          task={selectedTask}
          project={project}
          me={user}
          canEdit={canEditTask(selectedTask)}
          canChangeStatus={canChangeStatus(selectedTask)}
          onClose={() => setSelectedTask(null)}
          onUpdated={handleTaskUpdated}
          onDeleted={handleTaskDeleted}
        />
      )}

      {modal === "new-task" && (
        <Modal title="New Task" onClose={() => setModal(null)}>
          <TaskFormModal
            mode="create"
            project={project}
            onClose={() => setModal(null)}
            onSaved={handleTaskCreated}
          />
        </Modal>
      )}

      {modal === "add-member" && (
        <Modal title="Add Member" onClose={() => setModal(null)}>
          <AddMemberModal
            project={project}
            onClose={() => setModal(null)}
            onAdded={(user) =>
              handleMemberAdded({
                ...project,
                members: [
                  ...project.members,
                  { userId: user.id, projectId: project.id, createdAt: new Date().toISOString(), user },
                ],
              })
            }
          />
        </Modal>
      )}
    </div>
  );
}
