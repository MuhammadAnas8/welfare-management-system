"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePermissions } from "@/hooks/use-permissions";

import { useAllBranches } from "../branches.queries";

const ALL = "all";

interface BranchFilterProps {
  /** undefined means all branches */
  value: string | undefined;
  onChange: (branchId: string | undefined) => void;
}

/** Lists the branches the user can view. Hidden when there is nothing to choose. */
export function BranchFilter({ value, onChange }: BranchFilterProps) {
  const { data: branches = [] } = useAllBranches();
  const { canViewBranch } = usePermissions();
  const visible = branches.filter((branch) => canViewBranch(branch.id));

  if (visible.length < 2) return null;

  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? undefined : next)}
    >
      <SelectTrigger aria-label="Filter by branch" className="w-full sm:w-52">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All branches</SelectItem>
        {visible.map((branch) => (
          <SelectItem key={branch.id} value={branch.id}>
            {branch.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
