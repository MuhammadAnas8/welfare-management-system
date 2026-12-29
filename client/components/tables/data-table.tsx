import { cn } from "@/lib/utils";

interface Column<T> {
  key: keyof T;
  label: string;
  align?: "left" | "right";
  render?: (value: unknown, row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  title?: string;
  description?: string;

  columns: Column<T>[];
  data: T[];

  actions?: React.ReactNode;
}

export function DataTable<T>({
  title,
  description,
  columns,
  data,
  actions,
}: DataTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      {(title || description || actions) && (
        <div className="flex flex-col gap-4 border-b border-border px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            {title && (
              <h3 className="text-base font-semibold tracking-tight">
                {title}
              </h3>
            )}

            {description && (
              <p className="text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>

          {actions}
        </div>
      )}

      {/* MOBILE */}
      <div className="divide-y divide-border md:hidden">
        {data.map((row, index) => (
          <div
            key={index}
            className="space-y-3 p-4"
          >
            {columns.map((column) => (
              <div
                key={String(column.key)}
                className="flex items-start justify-between gap-4"
              >
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {column.label}
                </span>

                <div
                  className={cn(
                    "text-sm",
                    column.align === "right" &&
                      "text-right"
                  )}
                >
                  {column.render
                    ? column.render(
                        row[column.key],
                        row
                      )
                    : String(row[column.key])}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* DESKTOP */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {columns.map((column) => (
                <th
                  key={String(column.key)}
                  className={cn(
                    "px-5 py-3 text-sm font-semibold text-muted-foreground",
                    column.align === "right"
                      ? "text-right"
                      : "text-left"
                  )}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {data.map((row, index) => (
              <tr
                key={index}
                className="border-b border-border transition-colors hover:bg-muted/20"
              >
                {columns.map((column) => (
                  <td
                    key={String(column.key)}
                    className={cn(
                      "px-5 py-4 text-sm",
                      column.align === "right"
                        ? "text-right"
                        : "text-left"
                    )}
                  >
                    {column.render
                      ? column.render(
                          row[column.key],
                          row
                        )
                      : String(row[column.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}