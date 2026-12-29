"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { UserAccess } from "@/types/api/users.types";

import { USER_ACCESS_LABELS } from "../users.utils";

const ALL = "all";

interface UserAccessFilterProps {
  /** undefined means everyone */
  value: UserAccess | undefined;
  onChange: (access: UserAccess | undefined) => void;
}

export function UserAccessFilter({ value, onChange }: UserAccessFilterProps) {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) =>
        onChange(next === ALL ? undefined : (next as UserAccess))
      }
    >
      <SelectTrigger aria-label="Filter by access" className="w-full md:w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>Everyone</SelectItem>
        {Object.entries(USER_ACCESS_LABELS).map(([access, label]) => (
          <SelectItem key={access} value={access}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
