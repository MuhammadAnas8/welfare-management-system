"use client";

import { useRef, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type Cell,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, type LucideIcon } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingRows } from "@/components/shared/loading-state";
import { SectionCard } from "@/components/shared/section-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PaginationMeta } from "@/lib/api/response";
import { cn } from "@/lib/utils";

import { DataTablePagination } from "./data-table-pagination";

interface DataTableProps<TData> {
  columns: ColumnDef<TData>[];
  data: TData[] | undefined;
  getRowId: (row: TData) => string;

  title?: string;
  description?: string;
  actions?: React.ReactNode;

  /** Row content on small screens; use RecordRow. Without it, every column is listed. */
  renderMobileRow?: (row: TData) => React.ReactNode;

  isLoading?: boolean;
  /** Dims the rows while the next page loads */
  isRefreshing?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: {
    icon?: LucideIcon;
    title: string;
    description?: string;
    action?: React.ReactNode;
  };

  /** Server-side pagination: pass `meta` from the API response */
  pagination?: PaginationMeta;
  onPageChange?: (page: number) => void;
}

const ariaSort = { asc: "ascending", desc: "descending" } as const;

export function DataTable<TData>({
  columns,
  data = [],
  getRowId,
  title,
  description,
  actions,
  renderMobileRow,
  isLoading = false,
  isRefreshing = false,
  error,
  onRetry,
  empty = { title: "No records found" },
  pagination,
  onPageChange,
}: DataTableProps<TData>) {
  const topRef = useRef<HTMLDivElement>(null);
  const [sorting, setSorting] = useState<SortingState>([]);

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { sorting },
    onSortingChange: setSorting,
    // Sorting one page of a longer list would be misleading
    enableSorting: !pagination || pagination.lastPage <= 1,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  function renderBody() {
    if (isLoading) return <LoadingRows />;
    if (error) return <ErrorState error={error} onRetry={onRetry} plain />;
    if (data.length === 0) {
      return <EmptyState {...empty} icon={empty.icon ?? Inbox} plain />;
    }

    const rows = table.getRowModel().rows;

    return (
      <>
        <ul className="divide-y divide-border @4xl:hidden">
          {rows.map((row) =>
            renderMobileRow ? (
              <li key={row.id}>{renderMobileRow(row.original)}</li>
            ) : (
              <li key={row.id} className="space-y-2 p-4">
                {row.getVisibleCells().map((cell) => (
                  <MobileCell key={cell.id} cell={cell} />
                ))}
              </li>
            )
          )}
        </ul>

        <div className="hidden @4xl:block">
          <Table>
            <TableHeader className="bg-muted/50">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const { column } = header;
                    const isRight = column.columnDef.meta?.align === "right";
                    const sorted = column.getIsSorted();
                    const SortIcon =
                      sorted === "asc"
                        ? ArrowUp
                        : sorted === "desc"
                          ? ArrowDown
                          : ArrowUpDown;
                    const label = flexRender(
                      column.columnDef.header,
                      header.getContext()
                    );

                    return (
                      <TableHead
                        key={header.id}
                        aria-sort={sorted ? ariaSort[sorted] : undefined}
                        className={cn(
                          "px-5 text-muted-foreground",
                          isRight && "text-right"
                        )}
                      >
                        {column.getCanSort() ? (
                          <button
                            type="button"
                            onClick={column.getToggleSortingHandler()}
                            className="inline-flex items-center gap-1 rounded-sm outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            {label}
                            <SortIcon className="size-3.5" aria-hidden />
                          </button>
                        ) : (
                          label
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "px-5 py-3",
                        cell.column.columnDef.meta?.align === "right" &&
                          "text-right tabular-nums"
                      )}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </>
    );
  }

  return (
    // The layout depends on the space available, not the screen, because the
    // sidebar takes a large part of a tablet
    <div ref={topRef} className="@container scroll-mt-18">
      <SectionCard title={title} description={description} actions={actions}>
        <div
          aria-busy={isRefreshing}
          className={cn("transition-opacity", isRefreshing && "opacity-50")}
        >
          {renderBody()}
        </div>
        {pagination && onPageChange && !isLoading && !error && (
          <DataTablePagination
            meta={pagination}
            onPageChange={(page) => {
              onPageChange(page);
              topRef.current?.scrollIntoView({ block: "nearest" });
            }}
          />
        )}
      </SectionCard>
    </div>
  );
}

/** One "label: value" line of a mobile card. Without a text header, only the value shows. */
function MobileCell<TData>({ cell }: { cell: Cell<TData, unknown> }) {
  const { header } = cell.column.columnDef;
  const label = typeof header === "string" ? header : "";

  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      {label && <span className="shrink-0 text-muted-foreground">{label}</span>}
      <div
        className={cn(
          "min-w-0 break-words tabular-nums",
          label && "text-right",
          !label && cell.column.columnDef.meta?.align === "right" && "ml-auto"
        )}
      >
        {flexRender(cell.column.columnDef.cell, cell.getContext())}
      </div>
    </div>
  );
}
