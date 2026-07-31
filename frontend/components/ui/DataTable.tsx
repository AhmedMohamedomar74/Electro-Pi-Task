import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  keyFor: (row: T) => string;
  emptyState?: ReactNode;
}

export default function DataTable<T>({ columns, rows, keyFor, emptyState }: DataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-outline-variant bg-surface-low/60">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-5 py-3 text-xs font-bold uppercase tracking-wide text-on-surface-variant ${
                    col.className ?? ""
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/50">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-5 py-12">
                  {emptyState ?? (
                    <p className="text-center text-sm text-on-surface-variant">No rows to show.</p>
                  )}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={keyFor(row)} className="transition-colors hover:bg-background/60">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-5 py-4 ${col.className ?? ""}`}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
