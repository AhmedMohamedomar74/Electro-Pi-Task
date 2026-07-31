import type { TaskPriority } from "@/types/api";

const priorityStyles: Record<TaskPriority, string> = {
  LOW: "bg-surface-low text-outline",
  MEDIUM: "bg-primary/10 text-primary",
  HIGH: "bg-destructive/10 text-destructive",
};

export default function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-bold ${priorityStyles[priority]}`}
    >
      {priority}
    </span>
  );
}
