"use client";

import { FormDialog } from "@/components/forms/form-dialog";
import { SubmitButton } from "@/components/forms/submit-button";
import { DetailList } from "@/components/shared/detail-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { formatDate } from "@/lib/format";
import type { Branch } from "@/types/api/branches.types";

import { useUpdateBranch } from "../branches.queries";

interface BranchDetailsDialogProps {
  branch: Branch;
  /** The branch's money, already formatted */
  available: string;
  onEdit: () => void;
  onDeactivate: () => void;
  onClose: () => void;
}

export function BranchDetailsDialog({
  branch,
  available,
  onEdit,
  onDeactivate,
  onClose,
}: BranchDetailsDialogProps) {
  const updateBranch = useUpdateBranch();

  const items: { label: string; value: React.ReactNode }[] = [
    {
      label: "Status",
      value: <StatusBadge status={branch.is_active ? "active" : "inactive"} />,
    },
    { label: "Available", value: available },
    { label: "Country", value: branch.country },
    { label: "Currency", value: branch.currency_code },
  ];
  if (branch.description) {
    items.push({ label: "Description", value: branch.description });
  }
  items.push(
    { label: "Created by", value: branch.created_by_name ?? "—" },
    { label: "Created on", value: formatDate(branch.created_at) }
  );

  return (
    <FormDialog title={branch.name} onClose={onClose}>
      <DetailList items={items} />

      <DialogFooter>
        {branch.is_active ? (
          <Button variant="destructive" onClick={onDeactivate}>
            Deactivate
          </Button>
        ) : (
          <SubmitButton
            isSubmitting={updateBranch.isPending}
            onClick={() =>
              updateBranch.mutate(
                { id: branch.id, input: { is_active: true } },
                { onSuccess: onClose }
              )
            }
          >
            Reactivate
          </SubmitButton>
        )}
        <Button
          variant="outline"
          disabled={updateBranch.isPending}
          onClick={onEdit}
        >
          Edit
        </Button>
      </DialogFooter>
    </FormDialog>
  );
}
