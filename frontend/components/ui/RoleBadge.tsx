import type { Role } from "@/types/api";

interface RoleBadgeProps {
  role: Role;
}

export default function RoleBadge({ role }: RoleBadgeProps) {
  const isAdmin = role === "ADMIN";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-tight ${
        isAdmin ? "bg-primary/10 text-primary" : "bg-surface-low text-on-surface-variant"
      }`}
    >
      {role}
    </span>
  );
}
