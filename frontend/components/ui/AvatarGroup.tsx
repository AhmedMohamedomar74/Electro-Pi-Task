import Avatar from "./Avatar";
import type { User } from "@/types/api";

interface AvatarGroupProps {
  users: User[];
  max?: number;
  className?: string;
}

export default function AvatarGroup({ users, max = 4, className = "" }: AvatarGroupProps) {
  if (users.length === 0) return null;
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;

  return (
    <div className={`flex items-center -space-x-2 ${className}`}>
      {shown.map((user) => (
        <span key={user.id} className="rounded-full ring-2 ring-surface">
          <Avatar name={user.name} className="h-8 w-8" />
        </span>
      ))}
      {extra > 0 && (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-low text-xs font-bold text-on-surface-variant ring-2 ring-surface">
          +{extra}
        </span>
      )}
    </div>
  );
}
