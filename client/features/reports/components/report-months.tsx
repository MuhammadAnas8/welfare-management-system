"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { DataTable } from "@/components/tables/data-table";
import { formatCurrency } from "@/lib/format";
import type { Report, ReportMonth } from "@/types/api/reports.types";

import { getMonthName } from "../reports.period";
import { getMonthTables } from "../reports.utils";

const getName = ({ month }: ReportMonth) =>
  getMonthName(Number(month.slice(5, 7)));

const COLUMNS: ColumnDef<ReportMonth>[] = [
  {
    accessorKey: "month",
    header: "Month",
    cell: ({ row }) => (
      <span className="font-medium">{getName(row.original)}</span>
    ),
  },
  {
    accessorKey: "donated",
    header: "Donated",
    meta: { align: "right" },
    cell: ({ row: { original } }) =>
      formatCurrency(original.donated, original.currency),
  },
  {
    accessorKey: "spent",
    header: "Spent",
    meta: { align: "right" },
    cell: ({ row: { original } }) =>
      formatCurrency(original.spent, original.currency),
  },
];

/** Hidden when there is only one month. */
export function ReportMonths({ report }: { report: Report }) {
  return getMonthTables(report).map(({ currency, rows }) => (
    <DataTable
      key={currency}
      title={
        report.currencies.length > 1
          ? `Month by month · ${currency}`
          : "Month by month"
      }
      description={report.head_office ? "Money held by branches" : undefined}
      columns={COLUMNS}
      data={rows}
      getRowId={(row) => row.month}
      renderMobileRow={(row) => (
        // The amounts move under the month if they are too long to fit beside it
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 text-sm md:px-5">
          <p className="font-semibold">{getName(row)}</p>
          <dl className="ml-auto grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-right tabular-nums">
            <dt className="text-muted-foreground">Donated</dt>
            <dd className="font-semibold">
              {formatCurrency(row.donated, currency)}
            </dd>
            <dt className="text-muted-foreground">Spent</dt>
            <dd className="font-semibold">
              {formatCurrency(row.spent, currency)}
            </dd>
          </dl>
        </div>
      )}
    />
  ));
}
