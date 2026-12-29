"use client";

import { FormDialog } from "@/components/forms/form-dialog";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";

export interface ReportOptions {
  includeRecords: boolean;
  /** Only used with includeRecords */
  includeDonors: boolean;
}

interface OptionProps {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

function Option({
  label,
  description,
  checked,
  disabled,
  onChange,
}: OptionProps) {
  return (
    <label className="flex min-h-11 items-start gap-3 py-3 has-disabled:opacity-50">
      <input
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 accent-primary"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="space-y-0.5">
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-muted-foreground">
          {description}
        </span>
      </span>
    </label>
  );
}

interface ReportOptionsDialogProps {
  value: ReportOptions;
  onChange: (options: ReportOptions) => void;
  onClose: () => void;
}

export function ReportOptionsDialog({
  value,
  onChange,
  onClose,
}: ReportOptionsDialogProps) {
  const { includeRecords, includeDonors } = value;

  return (
    <FormDialog title="PDF options" onClose={onClose}>
      <div className="divide-y divide-border">
        <Option
          label="Include every donation and expense"
          description="Adds a list of all records to the end of the PDF."
          checked={includeRecords}
          onChange={(checked) =>
            // Names are never left on by accident
            onChange({ includeRecords: checked, includeDonors: false })
          }
        />
        <Option
          label="Show donor names"
          description="Anyone who gets the PDF can read them. Phone numbers are never included."
          checked={includeDonors}
          disabled={!includeRecords}
          onChange={(checked) => onChange({ ...value, includeDonors: checked })}
        />
      </div>
      <DialogFooter>
        <Button onClick={onClose}>Done</Button>
      </DialogFooter>
    </FormDialog>
  );
}
