"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Building2, Plus } from "lucide-react";

import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable } from "@/components/tables/data-table";
import { useDashboardStats } from "@/features/dashboard/dashboard.queries";
import { formatCurrency } from "@/lib/format";
import type { Branch } from "@/types/api/branches.types";

import { useBranches, useUpdateBranch } from "../branches.queries";
import { BranchDetailsDialog } from "./branch-details-dialog";
import { BranchFormDialog } from "./branch-form-dialog";

type OpenDialog =
  | { type: "create" }
  | { type: "details" | "edit" | "deactivate"; branch: Branch };

export function BranchesView() {
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const branches = useBranches({ page });
  const { data: stats } = useDashboardStats();
  const updateBranch = useUpdateBranch();

  const rows = branches.data?.data;
  const closeDialog = () => setDialog(null);

  function getAvailable(branchId: string) {
    const funds = stats?.branches.find(({ id }) => id === branchId);
    return funds ? formatCurrency(funds.available, funds.currency) : "—";
  }

  const columns: ColumnDef<Branch>[] = [
    {
      accessorKey: "name",
      header: "Branch",
      cell: ({ row: { original } }) => (
        <div className="max-w-60 whitespace-normal">
          <button
            type="button"
            className="rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => setDialog({ type: "details", branch: original })}
          >
            {original.name}
          </button>
          {original.description && (
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {original.description}
            </p>
          )}
        </div>
      ),
    },
    { accessorKey: "country", header: "Country" },
    { accessorKey: "currency_code", header: "Currency" },
    {
      id: "available",
      header: "Available",
      // Amounts are in different currencies, so sorting them would mislead
      enableSorting: false,
      meta: { align: "right" },
      cell: ({ row }) => (
        <span className="font-semibold">{getAvailable(row.original.id)}</span>
      ),
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge status={row.original.is_active ? "active" : "inactive"} />
      ),
    },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Branches"
        description="Manage branches and see the money they hold."
        primaryAction={{
          label: "Add branch",
          icon: Plus,
          onClick: () => setDialog({ type: "create" }),
        }}
      />

      <DataTable
        columns={columns}
        data={rows}
        getRowId={(branch) => branch.id}
        renderMobileRow={(branch) => (
          <RecordRow
            title={branch.name}
            subtitle={`${branch.country} · ${branch.currency_code}`}
            value={getAvailable(branch.id)}
            badge={!branch.is_active && <StatusBadge status="inactive" />}
            onClick={() => setDialog({ type: "details", branch })}
          />
        )}
        isLoading={branches.isLoading}
        isRefreshing={branches.isPlaceholderData}
        error={branches.error}
        onRetry={branches.refetch}
        empty={{
          icon: Building2,
          title: "No branches yet",
          description: "Add your first branch to start recording.",
        }}
        pagination={branches.data?.meta}
        onPageChange={setPage}
      />

      {dialog?.type === "create" && <BranchFormDialog onClose={closeDialog} />}
      {dialog?.type === "edit" && (
        <BranchFormDialog branch={dialog.branch} onClose={closeDialog} />
      )}
      {dialog?.type === "details" && (
        <BranchDetailsDialog
          // Refreshed if the list reloads while it is open
          branch={
            rows?.find(({ id }) => id === dialog.branch.id) ?? dialog.branch
          }
          available={getAvailable(dialog.branch.id)}
          onEdit={() => setDialog({ ...dialog, type: "edit" })}
          onDeactivate={() => setDialog({ ...dialog, type: "deactivate" })}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "deactivate" && (
        <ConfirmDialog
          title="Deactivate branch"
          description={`New records can't be added to ${dialog.branch.name} until you reactivate it. Its existing records stay.`}
          confirmLabel="Deactivate"
          isSubmitting={updateBranch.isPending}
          onConfirm={() =>
            updateBranch.mutate(
              { id: dialog.branch.id, input: { is_active: false } },
              { onSuccess: closeDialog }
            )
          }
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
