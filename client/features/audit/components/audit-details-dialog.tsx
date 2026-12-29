"use client";

import { FormDialog } from "@/components/forms/form-dialog";
import { DetailList } from "@/components/shared/detail-list";
import { formatDateTime } from "@/lib/format";
import type { AuditLog } from "@/types/api/audit.types";

import {
  getActionLabel,
  getAuditFields,
  getRecordName,
  getUserName,
  type AuditField,
} from "../audit.utils";

function ChangedValue({ value, oldValue }: AuditField) {
  return (
    <>
      {oldValue !== null && (
        <span className="block font-normal text-muted-foreground">
          <span className="sr-only">Before: </span>
          <s>{oldValue}</s>
        </span>
      )}
      <span className="block">
        <span className="sr-only">After: </span>
        {value}
      </span>
    </>
  );
}

interface AuditDetailsDialogProps {
  log: AuditLog;
  onClose: () => void;
}

export function AuditDetailsDialog({ log, onClose }: AuditDetailsDialogProps) {
  const { changes, details } = getAuditFields(log);
  const { user_name, user_email, branch_name } = log;

  return (
    <FormDialog
      title={getActionLabel(log)}
      description={getRecordName(log) ?? undefined}
      onClose={onClose}
    >
      <DetailList
        items={[
          {
            label: "Done by",
            value: (
              <>
                {getUserName(log)}
                {user_name && user_email && (
                  <span className="block text-xs font-normal break-all text-muted-foreground">
                    {user_email}
                  </span>
                )}
              </>
            ),
          },
          { label: "When", value: formatDateTime(new Date(log.created_at)) },
          ...(branch_name && log.subject !== "branches"
            ? [{ label: "Branch", value: branch_name }]
            : []),
        ]}
      />

      {changes.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold">What changed</h3>
          <DetailList
            items={changes.map((field) => ({
              label: field.label,
              value: <ChangedValue {...field} />,
            }))}
          />
        </section>
      )}

      {details.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold">
            {changes.length > 0 ? "Not changed" : "Details"}
          </h3>
          <DetailList
            items={details.map(({ label, value }) => ({ label, value }))}
          />
        </section>
      )}
    </FormDialog>
  );
}
