"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { HandCoins, Plus } from "lucide-react";

import { VoidDialog } from "@/components/forms/void-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import {
  ExportButton,
  type ExportColumn,
} from "@/components/shared/export-button";
import { FilterBar } from "@/components/shared/filter-bar";
import { SearchInput } from "@/components/shared/search-input";
import { SelectFilter } from "@/components/shared/select-filter";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable } from "@/components/tables/data-table";
import { useAllBranches } from "@/features/branches/branches.queries";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { usePermissions } from "@/hooks/use-permissions";
import { HEAD_OFFICE } from "@/lib/constants/organization";
import {
  formatMonths,
  getPeriodDays,
  PERIOD_LABELS,
  type Period,
} from "@/lib/dates";
import { formatCurrency, formatDate } from "@/lib/format";
import { donationsService } from "@/services/donations.service";
import type { Donation } from "@/types/api/donations.types";

import { useDonations, useVoidDonation } from "../donations.queries";
import { PAYMENT_METHOD_LABELS } from "../donations.utils";
import { DonationActions } from "./donation-actions";
import { DonationDetailsDialog } from "./donation-details-dialog";
import { DonationFormDialog } from "./donation-form-dialog";

const columns: ColumnDef<Donation>[] = [
  {
    accessorKey: "donor_name",
    header: "Donor",
    cell: ({ row: { original } }) => (
      <>
        <p className="font-medium">
          {original.donor_name}{" "}
          {original.is_voided && <StatusBadge status="voided" />}
        </p>
        {original.donor_phone && (
          <p className="text-xs text-muted-foreground">
            {original.donor_phone}
          </p>
        )}
      </>
    ),
  },
  {
    accessorKey: "amount",
    header: "Amount",
    // Amounts are in different currencies, so sorting them would mislead
    enableSorting: false,
    meta: { align: "right" },
    cell: ({ row: { original } }) => (
      <span className="font-semibold">
        {formatCurrency(original.amount, original.currency)}
      </span>
    ),
  },
  { accessorKey: "branch_name", header: "Given to" },
  { accessorKey: "created_by_name", header: "Recorded by" },
  {
    accessorKey: "donation_date",
    header: "Date",
    cell: ({ row }) => formatDate(row.original.donation_date),
  },
];

const EXPORT_COLUMNS: ExportColumn<Donation>[] = [
  { header: "Date", value: ({ donation_date }) => donation_date },
  { header: "Donor", value: ({ donor_name }) => donor_name, width: 28 },
  { header: "Phone", value: ({ donor_phone }) => donor_phone, width: 18 },
  { header: "Amount", value: ({ amount }) => amount },
  { header: "Currency", value: ({ currency }) => currency, width: 10 },
  {
    header: "Pays for",
    value: ({ covers_from, covers_to }) =>
      covers_from && covers_to
        ? formatMonths(covers_from, covers_to)
        : "One-time",
    width: 24,
  },
  {
    header: "Paid by",
    value: ({ payment_method }) =>
      payment_method && PAYMENT_METHOD_LABELS[payment_method],
    width: 22,
  },
  { header: "Given to", value: ({ branch_name }) => branch_name, width: 24 },
  { header: "Recorded by", value: (row) => row.created_by_name, width: 24 },
  { header: "Void reason", value: ({ void_reason }) => void_reason, width: 28 },
];

type OpenDialog =
  | { type: "create" }
  | { type: "details" | "edit" | "void"; donation: Donation };

export function DonationsView() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [branchId, setBranchId] = useState<string>();
  const [period, setPeriod] = useState<Period>();
  const [status, setStatus] = useState<"voided">();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const filters = {
    ...(branchId === HEAD_OFFICE
      ? { head_office: true as const }
      : { branch_id: branchId }),
    ...getPeriodDays(period),
    status,
    search: useDebouncedValue(search.trim()) || undefined,
  };
  const donations = useDonations({ ...filters, page });
  const { data: branches = [] } = useAllBranches();
  const voidDonation = useVoidDonation();
  const { isHeadOffice, canRecordInBranch, canManageBranch } = usePermissions();

  const recordableBranches = branches.filter(
    (branch) => branch.is_active && canRecordInBranch(branch.id)
  );
  const rows = donations.data?.data;
  const closeDialog = () => setDialog(null);

  const actionsColumn: ColumnDef<Donation> = {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    meta: { align: "right" },
    cell: ({ row: { original: donation } }) =>
      !donation.is_voided &&
      canManageBranch(donation.branch_id) && (
        <DonationActions
          donation={donation}
          onEdit={() => setDialog({ type: "edit", donation })}
          onVoid={() => setDialog({ type: "void", donation })}
        />
      ),
  };
  const hasActions = rows?.some(
    (row) => !row.is_voided && canManageBranch(row.branch_id)
  );

  function handleVoid(donation: Donation, reason: string) {
    voidDonation.mutate(
      { id: donation.id, reason },
      {
        onSuccess: () => {
          closeDialog();
          // Voided donations leave the list, so this page may now be empty
          if (rows?.length === 1 && page > 1) setPage(page - 1);
        },
      }
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Donations"
        description="Record and review donations."
        primaryAction={
          isHeadOffice || recordableBranches.length > 0
            ? {
                label: "Record donation",
                icon: Plus,
                onClick: () => setDialog({ type: "create" }),
              }
            : undefined
        }
      />

      <div className="flex flex-col gap-2 xl:flex-row">
        <SearchInput
          label="Search by donor or phone"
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
            label="Filter by date"
            allLabel="Any date"
            options={PERIOD_LABELS}
            value={period}
            onChange={(next) => {
              setPeriod(next);
              setPage(1);
            }}
          />
          <SelectFilter
            label="Filter by status"
            allLabel="Not voided"
            options={{ voided: "Voided" }}
            value={status}
            onChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
          />
          <ExportButton
            name="Donations"
            columns={EXPORT_COLUMNS}
            fetchPage={(paging) =>
              donationsService.list({ ...filters, ...paging })
            }
          />
        </FilterBar>
      </div>

      <DataTable
        columns={hasActions ? [...columns, actionsColumn] : columns}
        data={rows}
        getRowId={(donation) => donation.id}
        renderMobileRow={(donation) => (
          <RecordRow
            title={donation.donor_name}
            subtitle={
              <>
                {donation.branch_name} ·{" "}
                <span className="whitespace-nowrap">
                  {formatDate(donation.donation_date)}
                </span>
              </>
            }
            value={formatCurrency(donation.amount, donation.currency)}
            badge={donation.is_voided && <StatusBadge status="voided" />}
            onClick={() => setDialog({ type: "details", donation })}
          />
        )}
        isLoading={donations.isLoading}
        isRefreshing={donations.isPlaceholderData}
        error={donations.error}
        onRetry={donations.refetch}
        empty={
          search || branchId || period || status
            ? {
                icon: HandCoins,
                title: "No donations found",
                description: "Nothing matches these filters.",
              }
            : {
                icon: HandCoins,
                title: "No donations yet",
                description: "Recorded donations will show here.",
              }
        }
        pagination={donations.data?.meta}
        onPageChange={setPage}
      />

      {dialog?.type === "details" && (
        <DonationDetailsDialog
          donation={dialog.donation}
          canManage={canManageBranch(dialog.donation.branch_id)}
          onEdit={() => setDialog({ type: "edit", donation: dialog.donation })}
          onVoid={() => setDialog({ type: "void", donation: dialog.donation })}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "create" && (
        <DonationFormDialog
          branches={recordableBranches}
          defaultBranchId={branchId}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "edit" && (
        <DonationFormDialog
          donation={dialog.donation}
          branches={recordableBranches}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "void" && (
        <VoidDialog
          title="Void donation"
          description={`${formatCurrency(dialog.donation.amount, dialog.donation.currency)} from ${dialog.donation.donor_name} will leave the list and the totals. This can't be undone.`}
          isSubmitting={voidDonation.isPending}
          onConfirm={(reason) => handleVoid(dialog.donation, reason)}
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
