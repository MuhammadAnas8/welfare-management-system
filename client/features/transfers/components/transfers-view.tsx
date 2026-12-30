"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowLeftRight, Send } from "lucide-react";

import { ConfirmDialog } from "@/components/forms/confirm-dialog";
import { VoidDialog } from "@/components/forms/void-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { RecordRow } from "@/components/shared/record-row";
import {
  ExportButton,
  type ExportColumn,
} from "@/components/shared/export-button";
import { FilterBar } from "@/components/shared/filter-bar";
import { SelectFilter } from "@/components/shared/select-filter";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable } from "@/components/tables/data-table";
import { Button } from "@/components/ui/button";
import { useAllBranches } from "@/features/branches/branches.queries";
import { BranchFilter } from "@/features/branches/components/branch-filter";
import { useDashboardStats } from "@/features/dashboard/dashboard.queries";
import { usePermissions } from "@/hooks/use-permissions";
import { formatCurrency, formatDate } from "@/lib/format";
import { transfersService } from "@/services/transfers.service";
import type {
  Transfer,
  TransferFilterStatus,
} from "@/types/api/transfers.types";

import {
  useRejectTransfer,
  useTransfers,
  useUndoReceiveTransfer,
} from "../transfers.queries";
import {
  formatTransferAmount,
  getReceiverName,
  getSenderName,
  getTransferTitle,
  TRANSFER_FILTER_LABELS,
  TRANSFER_STATUS_LABELS,
} from "../transfers.utils";
import { CorrectTransferDialog } from "./correct-transfer-dialog";
import { ReceiveMoneyDialog } from "./receive-money-dialog";
import { RequestFundsDialog } from "./request-funds-dialog";
import { SendMoneyDialog } from "./send-money-dialog";
import { TransferDetailsDialog } from "./transfer-details-dialog";

const EXPORT_COLUMNS: ExportColumn<Transfer>[] = [
  { header: "Date", value: ({ submitted_at }) => submitted_at.slice(0, 10) },
  { header: "From", value: getSenderName, width: 24 },
  { header: "To", value: getReceiverName, width: 24 },
  { header: "Sent", value: (row) => row.amount_original },
  { header: "Currency", value: (row) => row.currency_original, width: 10 },
  { header: "Received", value: (row) => row.received_amount },
  { header: "Currency", value: (row) => row.currency_received, width: 10 },
  { header: "Asked for", value: (row) => row.requested_amount },
  { header: "Status", value: ({ status }) => TRANSFER_STATUS_LABELS[status] },
  { header: "Notes", value: ({ notes }) => notes, width: 40 },
];

type OpenDialog =
  | { type: "send" | "request" }
  | {
      type: "details" | "assign" | "receive" | "correct" | "undo" | "reject";
      transfer: Transfer;
    };

export function TransfersView() {
  const [page, setPage] = useState(1);
  const [branchId, setBranchId] = useState<string>();
  // The dashboard links to the transfers that wait for the user
  const linkedStatus = useSearchParams().get("status") ?? "";
  const [status, setStatus] = useState(
    Object.hasOwn(TRANSFER_FILTER_LABELS, linkedStatus)
      ? (linkedStatus as TransferFilterStatus)
      : undefined
  );
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const filters = { branch_id: branchId, status };
  const transfers = useTransfers({ ...filters, page });
  const { data: branches = [] } = useAllBranches();
  // Loaded here so the balances are ready when the form opens
  const { data: stats } = useDashboardStats();
  const rejectTransfer = useRejectTransfer();
  const undoReceive = useUndoReceiveTransfer();
  const { isHeadOffice, canManageBranch } = usePermissions();

  const managedBranches = branches.filter(
    (branch) => branch.is_active && canManageBranch(branch.id)
  );
  const canSend = !!stats && (isHeadOffice || managedBranches.length > 0);
  const closeDialog = () => setDialog(null);

  const columns: ColumnDef<Transfer>[] = [
    {
      id: "title",
      header: "Transfer",
      cell: ({ row: { original } }) => (
        <button
          type="button"
          className="rounded-sm text-left font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          onClick={() => setDialog({ type: "details", transfer: original })}
        >
          {getTransferTitle(original)}
        </button>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      meta: { align: "right" },
      cell: ({ row }) => (
        <span className="font-semibold">
          {formatTransferAmount(row.original)}
        </span>
      ),
    },
    {
      id: "received",
      header: "Received",
      meta: { align: "right" },
      cell: ({ row: { original } }) =>
        original.received_amount === null
          ? "—"
          : formatCurrency(
              original.received_amount,
              original.currency_received
            ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row: { original } }) => (
        <StatusBadge
          status={original.status}
          label={TRANSFER_STATUS_LABELS[original.status]}
        />
      ),
    },
    {
      id: "date",
      header: "Date",
      cell: ({ row }) => formatDate(row.original.submitted_at),
    },
  ];

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader
        title="Transfers"
        description="Money moving between branches and Head Office."
        primaryAction={
          canSend
            ? {
                label: "Send money",
                icon: Send,
                onClick: () => setDialog({ type: "send" }),
              }
            : undefined
        }
        actions={
          !isHeadOffice && managedBranches.length > 0 ? (
            <Button
              variant="outline"
              className="max-md:w-full"
              onClick={() => setDialog({ type: "request" })}
            >
              Ask for funds
            </Button>
          ) : undefined
        }
      />

      <FilterBar>
        <BranchFilter
          value={branchId}
          onChange={(next) => {
            setBranchId(next);
            setPage(1);
          }}
        />
        <SelectFilter
          label="Filter by status"
          allLabel="All statuses"
          options={TRANSFER_FILTER_LABELS}
          value={status}
          onChange={(next) => {
            setStatus(next);
            setPage(1);
          }}
        />
        <ExportButton
          name="Transfers"
          columns={EXPORT_COLUMNS}
          fetchPage={(paging) =>
            transfersService.list({ ...filters, ...paging })
          }
        />
      </FilterBar>

      <DataTable
        columns={columns}
        data={transfers.data?.data}
        getRowId={(transfer) => transfer.id}
        renderMobileRow={(transfer) => (
          <RecordRow
            title={getTransferTitle(transfer)}
            subtitle={formatDate(transfer.submitted_at)}
            value={formatTransferAmount(transfer)}
            badge={
              <StatusBadge
                status={transfer.status}
                label={TRANSFER_STATUS_LABELS[transfer.status]}
              />
            }
            onClick={() => setDialog({ type: "details", transfer })}
          />
        )}
        isLoading={transfers.isLoading}
        isRefreshing={transfers.isPlaceholderData}
        error={transfers.error}
        onRetry={transfers.refetch}
        empty={
          branchId || status
            ? {
                icon: ArrowLeftRight,
                title: "No transfers found",
                description: "Nothing matches these filters.",
              }
            : {
                icon: ArrowLeftRight,
                title: "No transfers yet",
                description: "Money sent and asked for will show here.",
              }
        }
        pagination={transfers.data?.meta}
        onPageChange={setPage}
      />

      {dialog?.type === "send" && <SendMoneyDialog onClose={closeDialog} />}
      {dialog?.type === "request" && (
        <RequestFundsDialog branches={managedBranches} onClose={closeDialog} />
      )}
      {dialog?.type === "details" && (
        <TransferDetailsDialog
          transfer={dialog.transfer}
          onAssign={() => setDialog({ ...dialog, type: "assign" })}
          onReceive={() => setDialog({ ...dialog, type: "receive" })}
          onCorrect={() => setDialog({ ...dialog, type: "correct" })}
          onReject={() => setDialog({ ...dialog, type: "reject" })}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "assign" && (
        <SendMoneyDialog request={dialog.transfer} onClose={closeDialog} />
      )}
      {dialog?.type === "receive" && (
        <ReceiveMoneyDialog transfer={dialog.transfer} onClose={closeDialog} />
      )}
      {dialog?.type === "correct" && (
        <CorrectTransferDialog
          transfer={dialog.transfer}
          onUndo={() => setDialog({ ...dialog, type: "undo" })}
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "undo" && (
        <ConfirmDialog
          title="Money never arrived"
          description={`The ${formatTransferAmount(dialog.transfer)} from ${getSenderName(dialog.transfer)} will be marked as on the way again. Head Office can then return it to the sender.`}
          confirmLabel="It never arrived"
          isSubmitting={undoReceive.isPending}
          onConfirm={() =>
            undoReceive.mutate(dialog.transfer.id, { onSuccess: closeDialog })
          }
          onClose={closeDialog}
        />
      )}
      {dialog?.type === "reject" && (
        <VoidDialog
          title={
            dialog.transfer.status === "requested"
              ? "Reject request"
              : "Reject transfer"
          }
          description={
            dialog.transfer.status === "requested"
              ? "No money will be sent."
              : `${formatTransferAmount(dialog.transfer)} goes back to the sender.`
          }
          confirmLabel="Reject"
          placeholder={
            dialog.transfer.status === "requested"
              ? "No longer needed"
              : "The money never arrived"
          }
          isSubmitting={rejectTransfer.isPending}
          onConfirm={(reason) =>
            rejectTransfer.mutate(
              { id: dialog.transfer.id, reason },
              { onSuccess: closeDialog }
            )
          }
          onClose={closeDialog}
        />
      )}
    </div>
  );
}
