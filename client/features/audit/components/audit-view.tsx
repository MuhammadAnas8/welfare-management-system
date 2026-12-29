"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/tables/data-table";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatDateTime } from "@/lib/format";
import type { AuditLog, AuditLogListParams } from "@/types/api/audit.types";

import { useAuditLogs } from "../audit.queries";
import {
  getActionLabel,
  getAuditAmount,
  getRecordName,
  getUserName,
} from "../audit.utils";
import { AuditDayFilter } from "./audit-day-filter";
import { AuditDetailsDialog } from "./audit-details-dialog";
import { AuditSubjectFilter } from "./audit-subject-filter";

type Filters = Pick<AuditLogListParams, "subject" | "branch_id" | "day">;

const formatTime = ({ created_at }: AuditLog) =>
  formatDateTime(new Date(created_at));

export function AuditView() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Filters>({});
  const [selected, setSelected] = useState<AuditLog | null>(null);

  const logs = useAuditLogs({
    ...filters,
    // While a year is being typed it is 0002, then 0020
    day: filters.day && filters.day >= "2000" ? filters.day : undefined,
    page,
    limit: 20,
    search: useDebouncedValue(search.trim()) || undefined,
  });
  const isFiltered =
    !!search || Object.values(filters).some((value) => value !== undefined);

  function changeFilters(next: Filters) {
    setFilters({ ...filters, ...next });
    setPage(1);
  }

  // The order is the point of this list, so no column can change it
  const columns: ColumnDef<AuditLog>[] = [
    {
      id: "action",
      header: "What",
      enableSorting: false,
      cell: ({ row: { original } }) => (
        <div className="max-w-72 whitespace-normal">
          <button
            type="button"
            className="rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => setSelected(original)}
          >
            {getActionLabel(original)}
          </button>
          <p className="text-xs break-words text-muted-foreground">
            {getRecordName(original)}
          </p>
        </div>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      enableSorting: false,
      meta: { align: "right" },
      cell: ({ row }) => (
        <span className="font-semibold">{getAuditAmount(row.original)}</span>
      ),
    },
    {
      id: "user",
      header: "Done by",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="max-w-44 break-words whitespace-normal">
          {getUserName(row.original)}
        </div>
      ),
    },
    {
      id: "branch",
      header: "Branch",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="max-w-44 whitespace-normal">
          {row.original.branch_name ?? "—"}
        </div>
      ),
    },
    {
      id: "created_at",
      header: "When",
      enableSorting: false,
      cell: ({ row }) => formatTime(row.original),
    },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Who changed what, and when. Nobody can edit this list."
      />

      <div className="flex flex-col gap-2 lg:flex-row">
        <SearchInput
          label="Search by who did it"
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
        <div className="grid grid-cols-2 gap-2 *:min-w-0 max-md:*:last:odd:col-span-2 md:flex">
          <AuditSubjectFilter
            value={filters.subject}
            onChange={(subject) => changeFilters({ subject })}
          />
          <AuditDayFilter
            value={filters.day}
            onChange={(day) => changeFilters({ day })}
          />
          <BranchFilter
            value={filters.branch_id}
            onChange={(branch_id) => changeFilters({ branch_id })}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={logs.data?.data}
        getRowId={(log) => log.id}
        renderMobileRow={(log) => (
          <RecordRow
            title={getActionLabel(log)}
            subtitle={
              <>
                <span className="block truncate">{getRecordName(log)}</span>
                {/* Wraps, because who did it must never be cut off */}
                <span className="block break-words">
                  {/* bdi keeps an Urdu name from mixing up the date after it */}
                  <bdi>{getUserName(log)}</bdi> ·{" "}
                  <span className="whitespace-nowrap">{formatTime(log)}</span>
                </span>
              </>
            }
            value={getAuditAmount(log)}
            onClick={() => setSelected(log)}
          />
        )}
        isLoading={logs.isLoading}
        isRefreshing={logs.isPlaceholderData}
        error={logs.error}
        onRetry={logs.refetch}
        empty={
          isFiltered
            ? {
                icon: ShieldCheck,
                title: "Nothing found",
                description: "Nothing matches these filters.",
              }
            : {
                icon: ShieldCheck,
                title: "Nothing here yet",
                description: "Changes people make will show here.",
              }
        }
        pagination={logs.data?.meta}
        onPageChange={setPage}
      />

      {selected && (
        <AuditDetailsDialog log={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
