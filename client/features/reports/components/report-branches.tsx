"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { RecordRow } from "@/components/shared/record-row";
import { DataTable } from "@/components/tables/data-table";
import { formatCurrency } from "@/lib/format";
import type { Report, ReportBranch } from "@/types/api/reports.types";

type AmountKey =
  "opening" | "donated" | "received" | "spent" | "sent" | "closing";

function amountColumn(key: AmountKey, header: string): ColumnDef<ReportBranch> {
  return {
    accessorKey: key,
    header,
    // Amounts are in different currencies, so sorting them would mislead
    enableSorting: false,
    meta: { align: "right" },
    cell: ({ row: { original } }) =>
      formatCurrency(original[key], original.currency),
  };
}

interface ReportBranchesProps {
  report: Report;
  onSelect: (branchId: string) => void;
}

/** Tap a branch for its own report. Hidden when there is just one. */
export function ReportBranches({ report, onSelect }: ReportBranchesProps) {
  if (report.branches.length < 2) return null;

  const columns: ColumnDef<ReportBranch>[] = [
    {
      accessorKey: "name",
      header: "Branch",
      cell: ({ row: { original } }) => (
        <div className="max-w-44 whitespace-normal">
          <button
            type="button"
            className="rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => onSelect(original.id)}
          >
            {original.name}
          </button>
        </div>
      ),
    },
    amountColumn("opening", "Opening"),
    amountColumn("donated", "Donated"),
    amountColumn("received", "Received"),
    amountColumn("spent", "Spent"),
    amountColumn("sent", "Sent"),
    amountColumn("closing", "Closing"),
  ];

  return (
    <DataTable
      title="Branches"
      description="Choose a branch for its own report"
      columns={columns}
      data={report.branches}
      getRowId={(branch) => branch.id}
      renderMobileRow={({ id, name, currency, donated, spent, closing }) => (
        <RecordRow
          title={name}
          subtitle={`Donated ${formatCurrency(donated, currency)} · Spent ${formatCurrency(spent, currency)}`}
          value={formatCurrency(closing, currency)}
          onClick={() => onSelect(id)}
        />
      )}
    />
  );
}
