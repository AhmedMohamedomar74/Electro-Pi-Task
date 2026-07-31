import type { TaskStatus } from "@/types/api";

const statusStyles: Record<TaskStatus, string> = {
  TODO: "bg-outline-variant/40 text-on-surface-variant",
  IN_PROGRESS: "bg-accent/10 text-accent",
  DONE: "bg-primary/10 text-primary",
};

const statusLabels: Record<TaskStatus, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

export default function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-bold ${statusStyles[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}
