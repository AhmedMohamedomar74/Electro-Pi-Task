import { Icon } from "./Icon";
import { useActionSlot } from "./action-slot";

interface TopbarProps {
  title: string;
  onMenuClick?: () => void;
}

export default function Topbar({ title, onMenuClick }: TopbarProps) {
  const { action } = useActionSlot();
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-outline-variant bg-surface px-6">
      <div className="flex min-w-0 items-center gap-3">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            className="-ml-2 rounded-lg p-2 text-outline transition-colors hover:bg-surface-low hover:text-on-surface lg:hidden"
            aria-label="Open navigation"
          >
            <Icon name="menu" className="h-6 w-6" />
          </button>
        )}
        <h1 className="truncate text-xl font-semibold text-on-surface">{title}</h1>
      </div>
      {action}
    </header>
  );
}
