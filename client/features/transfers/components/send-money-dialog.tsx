"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";

import { FormCurrencyInput } from "@/components/forms/form-currency-input";
import { FormDialog } from "@/components/forms/form-dialog";
import { FormInput } from "@/components/forms/form-input";
import { FormSelect } from "@/components/forms/form-select";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useAllBranches } from "@/features/branches/branches.queries";
import { useDashboardStats } from "@/features/dashboard/dashboard.queries";
import { usePermissions } from "@/hooks/use-permissions";
import { HEAD_OFFICE } from "@/lib/constants/organization";
import { createId } from "@/lib/create-id";
import { formatCurrency } from "@/lib/format";
import type { Transfer } from "@/types/api/transfers.types";

import { useAssignTransfer, useSendTransfer } from "../transfers.queries";
import { sendTransferSchema } from "../transfers.schemas";
import { formatTransferAmount, getReceiverName } from "../transfers.utils";

type SendInput = z.input<typeof sendTransferSchema>;
type SendOutput = z.output<typeof sendTransferSchema>;

interface SendMoneyDialogProps {
  /** Set to answer a branch's request instead of starting a new transfer */
  request?: Transfer;
  onClose: () => void;
}

const toBranchId = (value: string) =>
  value === HEAD_OFFICE ? undefined : value;

/** Branch admins send to Head Office. Head Office can send from and to anyone. */
export function SendMoneyDialog({ request, onClose }: SendMoneyDialogProps) {
  const { isHeadOffice, canManageBranch } = usePermissions();
  const { data: stats } = useDashboardStats();
  const { data: branches = [] } = useAllBranches();
  const sendTransfer = useSendTransfer();
  const assignTransfer = useAssignTransfer();
  const [id] = useState(createId);

  const holders = [
    ...(stats?.head_office
      ? [
          {
            id: HEAD_OFFICE,
            name: "Head Office",
            currency: "PKR",
            available: stats.head_office.available,
          },
        ]
      : []),
    ...(stats?.branches ?? []).filter(
      ({ id }) =>
        !branches.some((branch) => branch.id === id && !branch.is_active)
    ),
  ];
  const senders = holders.filter(
    ({ id }) =>
      (isHeadOffice || canManageBranch(id)) && id !== request?.to_branch_id
  );

  const { control, handleSubmit } = useForm<SendInput, unknown, SendOutput>({
    resolver: zodResolver(sendTransferSchema),
    defaultValues: {
      from: !isHeadOffice && senders.length === 1 ? senders[0].id : "",
      to: request?.to_branch_id ?? HEAD_OFFICE,
      amount: undefined,
      notes: "",
    },
  });

  const from = useWatch({ control, name: "from" });
  const sender = senders.find(({ id }) => id === from);

  function onSubmit({ from, to, amount, notes }: SendOutput) {
    if (request) {
      assignTransfer.mutate(
        { id: request.id, input: { from_branch_id: toBranchId(from), amount } },
        { onSuccess: onClose }
      );
    } else {
      sendTransfer.mutate(
        {
          id,
          from_branch_id: toBranchId(from),
          to_branch_id: toBranchId(to),
          amount,
          notes: notes || undefined,
        },
        { onSuccess: onClose }
      );
    }
  }

  return (
    <FormDialog
      title="Send money"
      description={
        request
          ? `${getReceiverName(request)} asked for ${formatTransferAmount(request)}. Choose who sends it.`
          : isHeadOffice
            ? "An admin of the receiving branch confirms the amount that arrives."
            : "Head Office confirms the amount that arrives in PKR."
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
        <FormSelect
          control={control}
          name="from"
          label="From"
          placeholder="Choose who sends it"
          options={senders.map(({ id, name, available, currency }) => ({
            value: id,
            label: `${name} · ${formatCurrency(available, currency)}`,
          }))}
          required
        />
        {isHeadOffice && !request && (
          <FormSelect
            control={control}
            name="to"
            label="To"
            options={holders.map(({ id, name }) => ({
              value: id,
              label: name,
            }))}
            required
          />
        )}
        <FormCurrencyInput
          control={control}
          name="amount"
          label="Amount to send"
          currency={sender?.currency}
          description={
            sender &&
            `Available: ${formatCurrency(sender.available, sender.currency)}`
          }
          required
        />
        {!request && (
          <FormInput
            control={control}
            name="notes"
            label="Note"
            placeholder="Monthly collection"
          />
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <SubmitButton
            isSubmitting={sendTransfer.isPending || assignTransfer.isPending}
          >
            Send money
          </SubmitButton>
        </DialogFooter>
      </form>
    </FormDialog>
  );
}
