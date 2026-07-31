"use client";

import { useState } from "react";
import Avatar from "@/components/ui/Avatar";
import PriorityBadge from "@/components/ui/PriorityBadge";
import StatusBadge from "@/components/ui/StatusBadge";
import { Icon } from "@/components/ui/Icon";
import { formatDate } from "@/lib/format";
import { TASK_STATUSES } from "@/types/api";
import type { Task, TaskStatus, User } from "@/types/api";

interface ProjectBoardProps {
  tasks: Task[];
  me: User | null;
  isAdmin: boolean;
  onSelectTask: (task: Task) => void;
  onCreateTask: () => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
}

const columnMeta: Record<TaskStatus, { label: string; dot: string }> = {
  TODO: { label: "To do", dot: "bg-outline" },
  IN_PROGRESS: { label: "In progress", dot: "bg-accent" },
  DONE: { label: "Done", dot: "bg-primary" },
};

export default function ProjectBoard({
  tasks,
  me,
  isAdmin,
  onSelectTask,
  onCreateTask,
  onStatusChange,
}: ProjectBoardProps) {
  const canChangeStatus = (task: Task) =>
    isAdmin || task.creatorId === me?.id || task.assigneeId === me?.id;

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overStatus, setOverStatus] = useState<TaskStatus | null>(null);

  return (
    <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-3 lg:overflow-visible">
      {TASK_STATUSES.map((status) => {
        const columnTasks = tasks.filter((t) => t.status === status);
        const meta = columnMeta[status];
        const isOver = overStatus === status && draggingId !== null;
        return (
          <section
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              setOverStatus(status);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setOverStatus((prev) => (prev === status ? null : prev));
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setOverStatus(null);
              const id = e.dataTransfer.getData("text/plain");
              const task = tasks.find((t) => t.id === id);
              if (task && status !== task.status && canChangeStatus(task)) {
                onStatusChange(task, status);
              }
              setDraggingId(null);
            }}
            className={`flex w-[280px] shrink-0 snap-center flex-col rounded-xl border bg-surface-low/50 transition-colors lg:w-auto ${
              isOver
                ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                : "border-outline-variant"
            }`}
          >
            <header className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                <h3 className="text-sm font-bold text-on-surface">{meta.label}</h3>
                <span className="rounded-md bg-surface px-2 py-0.5 text-xs font-bold text-on-surface-variant">
                  {columnTasks.length}
                </span>
              </div>
            </header>

            <div className="flex flex-col gap-3 p-3">
              {columnTasks.map((task) => {
                const draggable = canChangeStatus(task);
                return (
                  <article
                    key={task.id}
                    draggable={draggable}
                    onDragStart={(e) => {
                      setDraggingId(task.id);
                      e.dataTransfer.setData("text/plain", task.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setOverStatus(null);
                    }}
                    onClick={() => onSelectTask(task)}
                    className={`cursor-pointer rounded-xl border border-outline-variant bg-surface p-4 transition-all hover:-translate-y-0.5 hover:shadow-md ${
                      draggingId === task.id
                        ? "rotate-2 opacity-50 shadow-md"
                        : ""
                    } ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
                  >
                    <h4 className="mb-3 line-clamp-2 font-semibold text-on-surface">
                      {task.title}
                    </h4>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <PriorityBadge priority={task.priority} />
                      {canChangeStatus(task) ? (
                        <select
                          value={task.status}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            onStatusChange(task, e.target.value as TaskStatus)
                          }
                          className="rounded-md border border-outline-variant bg-surface px-2 py-1 text-xs font-bold text-on-surface focus:border-primary focus:outline-none"
                          aria-label={`Change status for ${task.title}`}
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
                    </div>
                    <div className="flex items-center justify-between">
                      {task.dueDate ? (
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-outline">
                          <Icon name="calendar" className="h-3.5 w-3.5" />
                          {formatDate(task.dueDate)}
                        </span>
                      ) : (
                        <span className="text-xs text-outline">No due date</span>
                      )}
                      {task.assignee ? (
                        <Avatar name={task.assignee.name} className="h-7 w-7 text-[10px]" />
                      ) : (
                        <span
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-surface-low text-outline"
                          aria-label="Unassigned"
                        >
                          <Icon name="user" className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}

              <button
                type="button"
                onClick={onCreateTask}
                className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-outline-variant py-2.5 text-sm font-semibold text-outline transition-colors hover:border-primary hover:text-primary"
              >
                <Icon name="plus" className="h-4 w-4" />
                Add task
              </button>
            </div>
          </section>
        );
      })}
    </div>
  );
}
