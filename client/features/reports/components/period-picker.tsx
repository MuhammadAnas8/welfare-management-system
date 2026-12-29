"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ReportType } from "@/types/api/reports.types";

import {
  changePeriodType,
  getNextPeriod,
  getPeriodHint,
  getPeriodLabel,
  getPreviousPeriod,
  hasNextPeriod,
  hasPreviousPeriod,
  type PeriodChoice,
} from "../reports.period";

const TYPES: { value: ReportType; label: string }[] = [
  { value: "month", label: "Month" },
  { value: "quarter", label: "Quarter" },
  { value: "year", label: "Year" },
];

interface PeriodPickerProps {
  value: PeriodChoice;
  onChange: (choice: PeriodChoice) => void;
}

export function PeriodPicker({ value, onChange }: PeriodPickerProps) {
  const hint = getPeriodHint(value);

  return (
    <>
      <Tabs
        value={value.type}
        onValueChange={(type) =>
          onChange(changePeriodType(value, type as ReportType))
        }
        className="md:w-64"
      >
        <TabsList
          aria-label="Length of the report"
          className="w-full group-data-horizontal/tabs:h-12 md:group-data-horizontal/tabs:h-9 md:pointer-coarse:group-data-horizontal/tabs:h-12"
        >
          {TYPES.map(({ value: type, label }) => (
            <TabsTrigger key={type} value={type}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex items-center justify-between gap-1 rounded-lg border border-border bg-card md:w-64">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous period"
          disabled={!hasPreviousPeriod(value)}
          onClick={() => onChange(getPreviousPeriod(value))}
        >
          <ChevronLeft />
        </Button>
        <p
          className="min-w-0 text-center text-sm font-semibold"
          aria-live="polite"
        >
          {getPeriodLabel(value)}
          {hint && (
            <span className="ml-1.5 font-normal text-muted-foreground">
              {hint}
            </span>
          )}
        </p>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next period"
          disabled={!hasNextPeriod(value)}
          onClick={() => onChange(getNextPeriod(value))}
        >
          <ChevronRight />
        </Button>
      </div>
    </>
  );
}
