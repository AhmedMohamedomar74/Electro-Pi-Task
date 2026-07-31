import Button from "./Button";
import { Icon } from "./Icon";

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destructive/10">
          <Icon name="alertTriangle" className="h-5 w-5 text-destructive" />
        </span>
        <div>
          <p className="font-semibold text-on-surface">Something went wrong</p>
          <p className="mt-0.5 text-sm text-on-surface-variant">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="shrink-0">
          Try again
        </Button>
      )}
    </div>
  );
}
