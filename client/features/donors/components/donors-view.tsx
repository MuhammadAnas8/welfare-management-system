"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Contact, UserPlus } from "lucide-react";

import {
  ExportButton,
  type ExportColumn,
} from "@/components/shared/export-button";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import { SearchInput } from "@/components/shared/search-input";
import { SelectFilter } from "@/components/shared/select-filter";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable } from "@/components/tables/data-table";
import { useAllBranches } from "@/features/branches/branches.queries";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePermissions } from "@/hooks/use-permissions";
import { HEAD_OFFICE } from "@/lib/constants/organization";
import { formatMonth } from "@/lib/dates";
import { formatDate } from "@/lib/format";
import { donorsService } from "@/services/donors.service";
import type { Donor, DonorStatus } from "@/types/api/donors.types";

import { useDonors } from "../donors.queries";
import { DONOR_STATUS_LABELS, getPaidBadge } from "../donors.utils";
import { DonorDetailsDialog } from "./donor-details-dialog";
import { DonorFormDialog } from "./donor-form-dialog";

type OpenDialog =
  { type: "create" } | { type: "details" | "edit"; donor: Donor };

const EXPORT_COLUMNS: ExportColumn<Donor>[] = [
  { header: "Name", value: ({ name }) => name, width: 28 },
  { header: "Phone", value: ({ phone }) => phone, width: 18 },
  { header: "Branch", value: ({ branch_name }) => branch_name, width: 24 },
  { header: "Status", value: (donor) => getPaidBadge(donor).label, width: 24 },
  {
    header: "Paid until",
    value: ({ paid_until }) => paid_until && formatMonth(paid_until),
  },
  { header: "Donations", value: ({ donation_count }) => donation_count },
  { header: "Last donation", value: (donor) => donor.last_donation_date },
];

export function DonorsView() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState<string>();
  const [status, setStatus] = useState<DonorStatus>();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const filters = {
    ...(branchId === HEAD_OFFICE
      ? { head_office: true as const }
      : { branch_id: branchId }),
    status,
    search: useDebouncedValue(search.trim()) || undefined,
  };
  const donors = useDonors({ ...filters, page, limit: 20 });
  const { data: branches = [] } = useAllBranches();
  const { isHeadOffice, canRecordInBranch } = usePermissions();

  const recordableBranches = branches.filter(
    (branch) => branch.is_active && canRecordInBranch(branch.id)
  );
  const closeDialog = () => setDialog(null);

  const columns: ColumnDef<Donor>[] = [
    {
      accessorKey: "name",
      header: "Name",
      enableSorting: false,
      cell: ({ row: { original } }) => (
        <div className="max-w-72 whitespace-normal">
          <button
            type="button"
            className="rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => setDialog({ type: "details", donor: original })}
          >
            {original.name}
          </button>
          {original.phone && (
            <p className="text-xs text-muted-foreground">{original.phone}</p>
          )}
        </div>
      ),
    },
    { accessorKey: "branch_name", header: "Donates to", enableSorting: false },
    {
      id: "status",
      header: "Status",
      enableSorting: false,
      cell: ({ row }) => <StatusBadge {...getPaidBadge(row.original)} />,
    },
    {
      accessorKey: "last_donation_date",
      header: "Last donation",
      enableSorting: false,
      cell: ({ row }) => formatDate(row.original.last_donation_date),
    },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Donors"
        description="Who donates, and until when they have paid."
        primaryAction={
          isHeadOffice || recordableBranches.length > 0
            ? {
                label: "Add donor",
                icon: UserPlus,
                onClick: () => setDialog({ type: "create" }),
              }
            : undefined
        }
      />

      <div className="flex flex-col gap-2 xl:flex-row">
        <SearchInput
          label="Search by name or phone"
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(1);
          }}
        />
        <FilterBar>
          <BranchFilter
            withHeadOffice
            value={branchId}
            onChange={(next) => {
              setBranchId(next);
              setPage(1);
            }}
          />
          <SelectFilter
            label="Filter by status"
            allLabel="All donors"
            options={DONOR_STATUS_LABELS}
            value={status}
            onChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
          />
          <ExportButton
            name="Donors"
            columns={EXPORT_COLUMNS}
            fetchPage={(paging) =>
              donorsService.list({ ...filters, ...paging })
            }
          />
        </FilterBar>
      </div>

      <DataTable
        columns={columns}
        data={donors.data?.data}
        getRowId={(donor) => donor.id}
        renderMobileRow={(donor) => (
          <RecordRow
            title={donor.name}
            subtitle={donor.branch_name}
            badge={<StatusBadge {...getPaidBadge(donor)} />}
            onClick={() => setDialog({ type: "details", donor })}
          />
        )}
        isLoading={donors.isLoading}
        isRefreshing={donors.isPlaceholderData}
        error={donors.error}
        onRetry={donors.refetch}
        empty={
          search || branchId || status
            ? {
                icon: Contact,
                title: "No donors found",
                description: "Nobody matches these filters.",
              }
            : {
                icon: Contact,
                title: "No donors yet",
                description: "Recording a donation adds the donor here.",
              }
        }
        pagination={donors.data?.meta}
        onPageChange={setPage}
      />

      {dialog?.type === "create" && (
        <DonorFormDialog
          branches={recordableBranches}
          defaultBranchId={branchId}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "details" && (
        <DonorDetailsDialog
          donor={dialog.donor}
          onEdit={() => setDialog({ type: "edit", donor: dialog.donor })}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "edit" && (
        <DonorFormDialog
          donor={dialog.donor}
          branches={recordableBranches}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
