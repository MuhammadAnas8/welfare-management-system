import type { PaginationParams } from "@/lib/api/response";

import type { CurrencyCode } from "./donations.types";

export type AuditSubject =
  | "donations"
  | "donors"
  | "expenses"
  | "transfers"
  | "branches"
  | "users"
  | "funds";

/** Entries can't be changed or deleted */
export interface AuditLog {
  id: string;
  action: string;
  subject: AuditSubject;
  entity_id: string;
  created_at: string;
  user_name: string | null;
  user_email: string | null;
  /** null for transfers, which have a sender and a receiver */
  branch_name: string | null;
  /** The sender of a transfer. null is Head Office. */
  from_branch_name: string | null;
  /** The receiver of a transfer. null is Head Office. */
  to_branch_name: string | null;
  /** The user who was changed */
  target_name: string | null;
  /** Of the amount, or of what was sent */
  currency: CurrencyCode | null;
  /** Before the change. An expense can move to Head Office money. */
  old_currency: CurrencyCode | null;
  /** Of what a transfer asked for or delivered */
  received_currency: CurrencyCode | null;
  /** The record before the change */
  old_data: Record<string, unknown> | null;
  /** Only what changed. Older entries have everything that was sent. */
  new_data: Record<string, unknown> | null;
}

export interface AuditLogListParams extends PaginationParams {
  subject?: AuditSubject;
  branch_id?: string;
  /** Part of the name or email of who did it */
  search?: string;
  /** YYYY-MM-DD, in Pakistan time */
  day?: string;
}
