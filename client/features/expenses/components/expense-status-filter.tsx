"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ExpenseStatus } from "@/types/api/expenses.types";

import { EXPENSE_STATUS_LABELS } from "../expenses.utils";

const ALL = "all";

interface ExpenseStatusFilterProps {
  /** undefined means every status */
  value: ExpenseStatus | undefined;
  onChange: (status: ExpenseStatus | undefined) => void;
}

export function ExpenseStatusFilter({
  value,
  onChange,
}: ExpenseStatusFilterProps) {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) =>
        onChange(next === ALL ? undefined : (next as ExpenseStatus))
      }
    >
      <SelectTrigger aria-label="Filter by status" className="w-full sm:w-52">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All statuses</SelectItem>
        {Object.entries(EXPENSE_STATUS_LABELS).map(([status, label]) => (
          <SelectItem key={status} value={status}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
