"use client";

import { useState } from "react";

import { RecordRow } from "@/components/shared/record-row";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/format";
import type { DashboardStats } from "@/types/api/stats.types";

const COLLAPSED_COUNT = 3;

interface BranchFundsProps {
  stats: DashboardStats;
  onSelect: (branchId: string) => void;
}

/** Tap a branch to see only its numbers. Hidden when there is just one. */
export function BranchFunds({ stats, onSelect }: BranchFundsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  // Branches with money first
  const branches = stats.branches.toSorted(
    (a, b) => Number(b.available > 0) - Number(a.available > 0)
  );

  if (branches.length < 2) return null;

  const visible = isExpanded ? branches : branches.slice(0, COLLAPSED_COUNT);

  return (
    <SectionCard title="Funds by branch" description="Tap a branch for its numbers">
      <ul className="divide-y divide-border">
        {visible.map(({ id, name, currency, available }) => (
          <li key={id}>
            <RecordRow
              title={name}
              value={formatCurrency(available, currency)}
              onClick={() => onSelect(id)}
            />
          </li>
        ))}
      </ul>
      {branches.length > COLLAPSED_COUNT && (
        <div className="border-t border-border p-2">
          <Button
            variant="ghost"
            className="w-full"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? "Show less" : `Show all ${branches.length} branches`}
          </Button>
        </div>
      )}
    </SectionCard>
  );
}
