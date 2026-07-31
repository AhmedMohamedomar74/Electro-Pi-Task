"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import TextInput from "@/components/ui/TextInput";
import { ApiError } from "@/lib/api/client";
import { createTask, updateTask } from "@/lib/api/tasks";
import type { Project, Task, TaskPriority } from "@/types/api";
import { TASK_PRIORITIES } from "@/types/api";

interface TaskFormModalProps {
  mode: "create" | "edit";
  project: Project;
  task?: Task;
  onClose: () => void;
  onSaved: (task: Task) => void;
}

const selectClass =
  "w-full rounded-lg border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

export default function TaskFormModal({
  mode,
  project,
  task,
  onClose,
  onSaved,
}: TaskFormModalProps) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "MEDIUM");
  const [dueDate, setDueDate] = useState(task?.dueDate?.slice(0, 10) ?? "");
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? "");
  const [titleError, setTitleError] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError(null);
    setTitleError(undefined);
  }, [mode, task?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTitleError(undefined);
    if (!title.trim()) {
      setTitleError("Title is required.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        dueDate: dueDate ? new Date(`${dueDate}T12:00:00`).toISOString() : null,
        assigneeId: assigneeId || null,
      };
      const saved =
        mode === "edit" && task
          ? await updateTask(task.id, payload)
          : await createTask({ ...payload, projectId: project.id });
      onSaved(saved);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-5">
      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <TextInput
        label="Title"
        name="title"
        placeholder="e.g. Implement login"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={titleError}
        required
      />
      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-on-surface-variant">Description</span>
        <textarea
          name="description"
          rows={3}
          placeholder="Add more detail..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="resize-none rounded-lg border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-on-surface-variant">Priority</span>
          <select
            name="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className={selectClass}
          >
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p.charAt(0) + p.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-on-surface-variant">Due date</span>
          <input
            type="date"
            name="dueDate"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className={selectClass}
          />
        </label>
      </div>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-on-surface-variant">Assignee</span>
        <select
          name="assigneeId"
          value={assigneeId}
          onChange={(e) => setAssigneeId(e.target.value)}
          className={selectClass}
        >
          <option value="">Unassigned</option>
          {project.members.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.user.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {mode === "create" ? "Create Task" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
