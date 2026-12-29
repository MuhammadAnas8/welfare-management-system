import { TransferStatus } from '../enums/transfer-status.enum.js';

/** A null branch means Head Office */
export interface Transfer {
  id: string;
  from_branch_id: string | null;
  to_branch_id: string | null;
  /** What was asked for, in the receiver's currency */
  requested_amount: number | null;
  /** What was sent, in the sender's currency */
  amount_original: number | null;
  currency_original: string | null;
  /** What arrived, in the receiver's currency */
  received_amount: number | null;
  currency_received: string;
  status: TransferStatus;
  notes: string | null;
  submitted_by: string;
  submitted_at: string;
  /** When the money left. Filled in by the database. */
  sent_at: string | null;
  received_by: string | null;
  received_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
}
