"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { RecordRow } from "@/components/shared/record-row";
import { StatusBadge, type Status } from "@/components/shared/status-badge";
import { DataTable } from "@/components/tables/data-table";
import { formatCurrency, formatDate } from "@/lib/format";

interface RecentDonation {
  id: string;
  donor: string;
  type: string;
  amount: number;
  date: string;
  status: Status;
}

// TODO: placeholder data until the donations API is connected
const donations: RecentDonation[] = [
  { id: "1", donor: "Muhammad Ahmad", type: "General Donation", amount: 15000, date: "2026-12-28", status: "approved" },
  { id: "2", donor: "Ali Hassan", type: "Zakat", amount: 7500, date: "2026-12-27", status: "approved" },
  { id: "3", donor: "Usman Tariq", type: "Sadqah", amount: 25000, date: "2026-12-26", status: "pending" },
];

const columns: ColumnDef<RecentDonation>[] = [
  { accessorKey: "donor", header: "Donor" },
  { accessorKey: "type", header: "Type" },
  {
    accessorKey: "amount",
    header: "Amount",
    meta: { align: "right" },
    cell: ({ row }) => formatCurrency(row.original.amount),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => formatDate(row.original.date),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
];

export function DashboardRecentDonations() {
  return (
    <DataTable
      title="Recent Donations"
      description="Latest donation records"
      columns={columns}
      data={donations}
      getRowId={(row) => row.id}
      renderMobileRow={(row) => (
        <RecordRow
          title={row.donor}
          subtitle={`${row.type} · ${formatDate(row.date)}`}
          value={formatCurrency(row.amount)}
          badge={<StatusBadge status={row.status} />}
        />
      )}
    />
  );
}
