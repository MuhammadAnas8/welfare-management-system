"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { HandCoins, Plus } from "lucide-react";

import { VoidDialog } from "@/components/forms/void-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import { DataTable } from "@/components/tables/data-table";
import { useAllBranches } from "@/features/branches/branches.queries";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { usePermissions } from "@/hooks/use-permissions";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Donation } from "@/types/api/donations.types";

import { useDonations, useVoidDonation } from "../donations.queries";
import { DonationActions } from "./donation-actions";
import { DonationDetailsDialog } from "./donation-details-dialog";
import { DonationFormDialog } from "./donation-form-dialog";

const columns: ColumnDef<Donation>[] = [
  {
    accessorKey: "donor_name",
    header: "Donor",
    cell: ({ row: { original } }) => (
      <>
        <p className="font-medium">{original.donor_name}</p>
        {original.donor_phone && (
          <p className="text-xs text-muted-foreground">{original.donor_phone}</p>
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
  { accessorKey: "branch_name", header: "Branch" },
  { accessorKey: "created_by_name", header: "Recorded by" },
  {
    accessorKey: "created_at",
    header: "Date",
    cell: ({ row }) => formatDate(row.original.created_at),
  },
];

type OpenDialog =
  | { type: "create" }
  | { type: "details" | "edit" | "void"; donation: Donation };

export function DonationsView() {
  const [page, setPage] = useState(1);
  const [branchId, setBranchId] = useState<string>();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const donations = useDonations({ page, branch_id: branchId });
  const { data: branches = [] } = useAllBranches();
  const voidDonation = useVoidDonation();
  const { canRecordInBranch, canManageBranchDonations } = usePermissions();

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
      canManageBranchDonations(donation.branch_id) && (
        <DonationActions
          donation={donation}
          onEdit={() => setDialog({ type: "edit", donation })}
          onVoid={() => setDialog({ type: "void", donation })}
        />
      ),
  };
  const hasActions = rows?.some((row) =>
    canManageBranchDonations(row.branch_id)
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
          recordableBranches.length > 0
            ? {
                label: "Record donation",
                icon: Plus,
                onClick: () => setDialog({ type: "create" }),
              }
            : undefined
        }
      />

      <BranchFilter
        value={branchId}
        onChange={(next) => {
          setBranchId(next);
          setPage(1);
        }}
      />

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
                  {formatDate(donation.created_at)}
                </span>
              </>
            }
            value={formatCurrency(donation.amount, donation.currency)}
            onClick={() => setDialog({ type: "details", donation })}
          />
        )}
        isLoading={donations.isLoading}
        isRefreshing={donations.isPlaceholderData}
        error={donations.error}
        onRetry={donations.refetch}
        empty={{
          icon: HandCoins,
          title: "No donations yet",
          description: branchId
            ? "This branch has no donations."
            : "Recorded donations will show here.",
        }}
        pagination={donations.data?.meta}
        onPageChange={setPage}
      />

      {dialog?.type === "details" && (
        <DonationDetailsDialog
          donation={dialog.donation}
          canManage={canManageBranchDonations(dialog.donation.branch_id)}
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
