"use client";

import { X } from "lucide-react";
import type { Control } from "react-hook-form";

import { FormField } from "@/components/forms/form-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDonors } from "@/features/donors/donors.queries";
import { getPaidBadge } from "@/features/donors/donors.utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { HEAD_OFFICE } from "@/lib/constants/organization";
import type { Donor } from "@/types/api/donors.types";

import type {
  DonationFormInput,
  DonationFormValues,
} from "../donations.schemas";

const MAX_SUGGESTIONS = 5;

interface DonorFieldProps {
  control: Control<DonationFormInput, unknown, DonationFormValues>;
  /** Branch or HEAD_OFFICE. Empty until one is chosen. */
  branchId: string;
  donorId: string;
  name: string;
  onSelect: (donor: Donor) => void;
  onClear: () => void;
}

/** Type a name, then tap someone in the list, or go on to add someone new */
export function DonorField({
  control,
  branchId,
  donorId,
  name,
  onSelect,
  onClear,
}: DonorFieldProps) {
  const search = useDebouncedValue(name.trim());
  const isSearching = !donorId && !!branchId && search.length >= 2;
  const { data } = useDonors(
    {
      ...(branchId === HEAD_OFFICE
        ? { head_office: true }
        : { branch_id: branchId }),
      search,
      // Someone who stopped can start again
      status: "all",
      limit: MAX_SUGGESTIONS,
    },
    isSearching
  );
  const suggestions = isSearching ? (data?.data ?? []) : [];

  function getHint() {
    if (donorId) return undefined;
    if (suggestions.length > 0) {
      return "Tap the donor if they are in the list below";
    }
    return isSearching && data ? "New donor. They will be added." : undefined;
  }

  return (
    <div className="grid gap-2">
      <FormField
        control={control}
        name="donor_name"
        label="Donor"
        description={getHint()}
        required
      >
        {(field, a11y) => (
          <div className="relative">
            <Input
              {...field}
              {...a11y}
              value={String(field.value ?? "")}
              autoComplete="off"
              readOnly={!!donorId}
              className={donorId ? "bg-muted pr-12" : undefined}
            />
            {donorId && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Choose another donor"
                className="absolute inset-y-0 right-0"
                onClick={onClear}
              >
                <X />
              </Button>
            )}
          </div>
        )}
      </FormField>

      {suggestions.length > 0 && (
        <ul
          aria-label="Donors with this name"
          className="divide-y divide-border overflow-hidden rounded-lg border border-border"
        >
          {suggestions.map((donor) => (
            <li key={donor.id}>
              <button
                type="button"
                className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset active:bg-muted"
                onClick={() => onSelect(donor)}
              >
                <span className="min-w-0">
                  <span className="block font-medium break-words">
                    {donor.name}
                  </span>
                  {donor.phone && (
                    <span className="block text-xs text-muted-foreground">
                      {donor.phone}
                    </span>
                  )}
                </span>
                <StatusBadge {...getPaidBadge(donor)} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
