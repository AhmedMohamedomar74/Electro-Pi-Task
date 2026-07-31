"use client";

import { useState } from "react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import PriorityBadge from "@/components/ui/PriorityBadge";
import StatusBadge from "@/components/ui/StatusBadge";
import { Icon } from "@/components/ui/Icon";
import { deleteTask, updateTaskStatus } from "@/lib/api/tasks";
import { formatDate, formatDateTime } from "@/lib/format";
import { TASK_STATUSES } from "@/types/api";
import type { Project, Task, TaskStatus, User } from "@/types/api";
import TaskFormModal from "./TaskFormModal";

interface TaskDetailPanelProps {
  task: Task;
  project: Project;
  me: User | null;
  canEdit: boolean;
  canChangeStatus: boolean;
  onClose: () => void;
  onUpdated: (task: Task) => void;
  onDeleted: () => void;
}

export default function TaskDetailPanel({
  task,
  project,
  canEdit,
  canChangeStatus,
  onClose,
  onUpdated,
  onDeleted,
}: TaskDetailPanelProps) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const handleStatusChange = async (status: TaskStatus) => {
    setStatusError(null);
    try {
      const updated = await updateTaskStatus(task.id, status);
      onUpdated(updated);
    } catch {
      setStatusError("You don't have permission to change this task's status.");
    }
  };

  if (editing) {
    return (
      <aside className="fixed inset-y-0 right-0 z-40 flex w-full flex-col overflow-y-auto border-l border-outline-variant bg-surface shadow-xl sm:max-w-[420px]">
        <header className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <h3 className="text-lg font-semibold text-on-surface">Edit Task</h3>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-lg p-1.5 text-outline transition-colors hover:bg-surface-low hover:text-on-surface"
            aria-label="Close panel"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </header>
        <div className="px-6 py-6">
          <TaskFormModal
            mode="edit"
            project={project}
            task={task}
            onClose={() => setEditing(false)}
            onSaved={onUpdated}
          />
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 flex w-full flex-col overflow-y-auto border-l border-outline-variant bg-surface shadow-xl sm:max-w-[420px]"
      aria-label="Task details"
    >
      <header className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
        <h3 className="text-lg font-semibold text-on-surface">Task Details</h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-outline transition-colors hover:bg-surface-low hover:text-on-surface"
          aria-label="Close panel"
        >
          <Icon name="close" className="h-5 w-5" />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-6 px-6 py-6">
        <div>
          <h2 className="mb-3 text-xl font-semibold text-on-surface">{task.title}</h2>
          <div className="flex flex-wrap items-center gap-2">
            {canChangeStatus ? (
              <select
                value={task.status}
                onChange={(e) => void handleStatusChange(e.target.value as TaskStatus)}
                className="rounded-md border border-outline-variant bg-surface px-2 py-1 text-xs font-bold text-on-surface focus:border-primary focus:outline-none"
                aria-label="Change status"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace("_", " ")}
                  </option>
                ))}
              </select>
            ) : (
              <StatusBadge status={task.status} />
            )}
            <PriorityBadge priority={task.priority} />
          </div>
          {statusError && <p className="mt-2 text-sm text-destructive">{statusError}</p>}
        </div>

        <div>
          <h4 className="mb-2 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">
            Description
          </h4>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-on-surface">
            {task.description || "No description."}
          </p>
        </div>

        <dl className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-sm text-on-surface-variant">Assignee</dt>
            <dd className="flex items-center gap-2">
              {task.assignee ? (
                <>
                  <Avatar name={task.assignee.name} className="h-6 w-6 text-[10px]" />
                  <span className="text-sm font-semibold text-on-surface">
                    {task.assignee.name}
                  </span>
                </>
              ) : (
                <span className="text-sm text-outline">Unassigned</span>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-sm text-on-surface-variant">Due date</dt>
            <dd className="text-sm font-semibold text-on-surface">
              {formatDate(task.dueDate) || "No due date"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-sm text-on-surface-variant">Created by</dt>
            <dd className="text-sm font-semibold text-on-surface">{task.creator.name}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-sm text-on-surface-variant">Created</dt>
            <dd className="text-sm font-semibold text-on-surface">
              {formatDateTime(task.createdAt)}
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-col gap-3 border-t border-outline-variant pt-4">
          {canEdit && (
            <>
              {!confirmDelete ? (
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setEditing(true)} className="flex-1">
                    <Icon name="pencil" className="h-4 w-4" />
                    Edit Task
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => setConfirmDelete(true)}
                    className="flex-1"
                  >
                    <Icon name="trash" className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              ) : (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4">
                  <p className="mb-3 text-sm text-on-surface">
                    Delete <span className="font-semibold">{task.title}</span>? This can&apos;t be
                    undone.
                  </p>
                  <div className="flex justify-end gap-3">
                    <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
                      Cancel
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={async () => {
                        try {
                          await deleteTask(task.id);
                          onDeleted();
                        } catch {
                          setStatusError("Could not delete this task.");
                        }
                      }}
                    >
                      Delete Task
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
          <p className="text-center text-xs text-outline">
            {canEdit
              ? "Only the creator or an admin can edit this task."
              : canChangeStatus
                ? "You can update this task's status as its assignee."
                : "You can view this task, but only the creator or an admin can edit it."}
          </p>
        </div>
      </div>
    </aside>
  );
}
