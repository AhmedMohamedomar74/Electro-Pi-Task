import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

interface EmptyStateProps {
  icon: IconName;
  title: string;
  description: string;
  action?: ReactNode;
}

export default function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
        <Icon name={icon} className="h-10 w-10 text-primary/40" />
      </div>
      <h2 className="mb-2 text-xl font-semibold text-on-surface">{title}</h2>
      <p className="mb-8 max-w-[340px] text-base text-on-surface-variant">{description}</p>
      {action}
    </div>
  );
}
