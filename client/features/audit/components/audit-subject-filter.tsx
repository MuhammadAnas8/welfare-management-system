"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AuditSubject } from "@/types/api/audit.types";

import { AUDIT_SUBJECT_LABELS } from "../audit.utils";

const ALL = "all";

interface AuditSubjectFilterProps {
  /** undefined means everything */
  value: AuditSubject | undefined;
  onChange: (subject: AuditSubject | undefined) => void;
}

export function AuditSubjectFilter({
  value,
  onChange,
}: AuditSubjectFilterProps) {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) =>
        onChange(next === ALL ? undefined : (next as AuditSubject))
      }
    >
      <SelectTrigger aria-label="Filter by type" className="w-full md:w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>Everything</SelectItem>
        {Object.entries(AUDIT_SUBJECT_LABELS).map(([subject, label]) => (
          <SelectItem key={subject} value={subject}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
