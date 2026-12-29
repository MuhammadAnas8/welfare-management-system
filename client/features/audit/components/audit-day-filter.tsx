"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface AuditDayFilterProps {
  /** YYYY-MM-DD. undefined means any day. */
  value: string | undefined;
  onChange: (day: string | undefined) => void;
}

export function AuditDayFilter({ value, onChange }: AuditDayFilterProps) {
  return (
    <div className="relative w-full md:w-44">
      <Input
        type="date"
        // Stops browsers from accepting six-digit years
        max="9999-12-31"
        aria-label="Filter by day"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || undefined)}
        className={cn(
          "peer appearance-none",
          value
            ? // The clear button takes the place of the calendar icon
              "pr-11 [&::-webkit-calendar-picker-indicator]:hidden"
            : // Browsers show "dd/mm/yyyy" or nothing at all, so the label below replaces it
              "not-focus:text-transparent"
        )}
      />
      {value ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Any day"
          className="absolute inset-y-0 right-0"
          onClick={() => onChange(undefined)}
        >
          <X />
        </Button>
      ) : (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-base peer-focus:hidden md:text-sm md:pointer-coarse:text-base"
        >
          Any day
        </span>
      )}
    </div>
  );
}
