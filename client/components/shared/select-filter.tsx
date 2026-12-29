"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL = "all";

interface SelectFilterProps<Value extends string> {
  /** Read out by screen readers, such as "Filter by status" */
  label: string;
  /** Shown when nothing is chosen, such as "All statuses" */
  allLabel: string;
  options: Partial<Record<Value, string>>;
  /** undefined means no filter */
  value: Value | undefined;
  onChange: (value: Value | undefined) => void;
}

export function SelectFilter<Value extends string>({
  label,
  allLabel,
  options,
  value,
  onChange,
}: SelectFilterProps<Value>) {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) =>
        onChange(next === ALL ? undefined : (next as Value))
      }
    >
      <SelectTrigger aria-label={label} className="w-full md:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {Object.entries<string | undefined>(options).map(([key, name]) => (
          <SelectItem key={key} value={key}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
