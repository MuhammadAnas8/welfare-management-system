"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMonth, getThisMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { DonorDonation } from "@/types/api/donors.types";

/** Which months of a year are paid */
export function DonorMonths({ donations }: { donations: DonorDonation[] }) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const months = Array.from(
    { length: 12 },
    (_, index) => `${year}-${String(index + 1).padStart(2, "0")}-01`
  );
  const isPaid = (month: string) =>
    donations.some(
      ({ covers_from, covers_to }) =>
        covers_from && covers_to && covers_from <= month && month <= covers_to
    );

  return (
    <section aria-label="Paid months" className="space-y-2">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Previous year"
          onClick={() => setYear(year - 1)}
        >
          <ChevronLeft />
        </Button>
        <p aria-live="polite" className="text-sm font-semibold tabular-nums">
          {year}
        </p>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Next year"
          onClick={() => setYear(year + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {months.map((month) => {
          const paid = isPaid(month);
          return (
            <li
              key={month}
              className={cn(
                "flex h-10 items-center justify-center gap-1 rounded-lg border text-xs font-medium",
                paid
                  ? "border-success/20 bg-success-muted text-success"
                  : "border-border text-muted-foreground",
                month === getThisMonth() && "ring-2 ring-ring/50"
              )}
            >
              {paid && <Check className="size-3.5" aria-hidden />}
              {formatMonth(month).slice(0, 3)}
              <span className="sr-only">{paid ? "paid" : "not paid"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
