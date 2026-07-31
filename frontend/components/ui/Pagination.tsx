import Button from "./Button";
import { Icon } from "./Icon";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, total, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-on-surface-variant">
        {total} {total === 1 ? "item" : "items"} total
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          className="px-4 py-2"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <Icon name="chevronLeft" className="h-4 w-4" />
          Previous
        </Button>
        <span className="px-2 text-sm font-semibold text-on-surface">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="secondary"
          className="px-4 py-2"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
          <Icon name="chevronRight" className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
