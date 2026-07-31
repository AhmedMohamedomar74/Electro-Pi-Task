interface LoadingSkeletonProps {
  variant?: "card" | "row" | "column";
  count?: number;
}

function SkeletonCard() {
  return (
    <div className="flex animate-pulse flex-col gap-4 rounded-xl border border-outline-variant bg-surface p-5">
      <div className="flex items-center justify-between">
        <div className="h-12 w-12 rounded-xl bg-surface-low" />
        <div className="h-6 w-6 rounded-full bg-surface-low" />
      </div>
      <div className="h-5 w-3/4 rounded bg-surface-low" />
      <div className="h-4 w-full rounded bg-surface-low" />
      <div className="h-4 w-2/3 rounded bg-surface-low" />
      <div className="mt-auto flex items-center gap-3 pt-2">
        <div className="h-8 w-8 rounded-full border-2 border-surface bg-surface-low" />
        <div className="h-8 w-8 rounded-full border-2 border-surface bg-surface-low" />
        <div className="h-8 w-8 rounded-full border-2 border-surface bg-surface-low" />
      </div>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex animate-pulse items-center gap-4 rounded-xl border border-outline-variant bg-surface p-4">
      <div className="h-10 w-10 shrink-0 rounded-lg bg-surface-low" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-4 w-1/3 rounded bg-surface-low" />
        <div className="h-3 w-1/2 rounded bg-surface-low" />
      </div>
      <div className="h-8 w-20 shrink-0 rounded-full bg-surface-low" />
    </div>
  );
}

export default function LoadingSkeleton({
  variant = "card",
  count = 6,
}: LoadingSkeletonProps) {
  const items = Array.from({ length: count });
  return (
    <>
      {variant === "card" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}
      {variant === "row" && (
        <div className="flex flex-col gap-3">
          {items.map((_, i) => (
            <SkeletonRow key={i} />
          ))}
        </div>
      )}
      {variant === "column" && (
        <div className="flex flex-col gap-4">
          {items.map((_, i) => (
            <div
              key={i}
              className="flex animate-pulse flex-col gap-3 rounded-xl border border-outline-variant bg-surface p-5"
            >
              <div className="h-5 w-1/2 rounded bg-surface-low" />
              <div className="h-4 w-full rounded bg-surface-low" />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
