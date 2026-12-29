"use client";

import { CalendarDays } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type DashboardRange =
  | "1m"
  | "3m"
  | "6m"
  | "1y"
  | "all";

interface DashboardFilterProps {
  value: DashboardRange;
  onChange: (value: DashboardRange) => void;
}

export function DashboardFilter({
  value,
  onChange,
}: DashboardFilterProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="hidden items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 md:flex">
        <CalendarDays className="size-4 text-muted-foreground" />

        <span className="text-sm font-medium text-muted-foreground">
          Filter
        </span>
      </div>

      <Select
        value={value}
        onValueChange={(value) =>
          onChange(value as DashboardRange)
        }
      >
        <SelectTrigger className="h-11 w-45 rounded-xl border-border bg-card shadow-sm">
          <SelectValue placeholder="Select range" />
        </SelectTrigger>

        <SelectContent>
          <SelectItem value="1m">
            This Month
          </SelectItem>

          <SelectItem value="3m">
            Last 3 Months
          </SelectItem>

          <SelectItem value="6m">
            Last 6 Months
          </SelectItem>

          <SelectItem value="1y">
            This Year
          </SelectItem>

          <SelectItem value="all">
            All Time
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}