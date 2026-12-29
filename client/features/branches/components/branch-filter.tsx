"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePermissions } from "@/hooks/use-permissions";
import { HEAD_OFFICE } from "@/lib/constants/organization";

import { useAllBranches } from "../branches.queries";

const ALL = "all";

interface BranchFilterProps {
  /** undefined means all branches */
  value: string | undefined;
  onChange: (branchId: string | undefined) => void;
  /** Only list branches the user manages */
  managedOnly?: boolean;
  /** Also offer Head Office, as HEAD_OFFICE, to its admins */
  withHeadOffice?: boolean;
}

/** Lists the branches the user can view. Hidden when there is nothing to choose. */
export function BranchFilter({
  value,
  onChange,
  managedOnly = false,
  withHeadOffice = false,
}: BranchFilterProps) {
  const { data: branches = [] } = useAllBranches();
  const { isHeadOffice, canViewBranch, canManageBranch } = usePermissions();
  const visible = branches.filter(({ id }) =>
    managedOnly ? canManageBranch(id) : canViewBranch(id)
  );

  const offersHeadOffice = withHeadOffice && isHeadOffice;
  if (visible.length + Number(offersHeadOffice) < 2) return null;

  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? undefined : next)}
    >
      <SelectTrigger aria-label="Filter by branch" className="w-full sm:w-52">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>
          {offersHeadOffice ? "Everyone" : "All branches"}
        </SelectItem>
        {offersHeadOffice && (
          <SelectItem value={HEAD_OFFICE}>Head Office</SelectItem>
        )}
        {visible.map((branch) => (
          <SelectItem key={branch.id} value={branch.id}>
            {branch.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
