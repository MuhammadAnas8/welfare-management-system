import { PAYMENT_METHOD_LABELS } from "@/features/donations/donations.utils";
import {
  EXPENSE_STATUS_LABELS,
  FUND_SOURCE_LABELS,
  getCategoryLabel,
} from "@/features/expenses/expenses.utils";
import {
  BRANCH_ROLE_LABELS,
  GLOBAL_ROLE_LABELS,
} from "@/features/users/users.utils";
import { formatMonth } from "@/lib/dates";
import { formatCurrency, formatDate } from "@/lib/format";
import type { AuditLog, AuditSubject } from "@/types/api/audit.types";

export const AUDIT_SUBJECT_LABELS: Record<AuditSubject, string> = {
  donations: "Donations",
  donors: "Donors",
  expenses: "Expenses",
  transfers: "Transfers",
  branches: "Branches",
  users: "Users",
  funds: "Balances & Rates",
};

const ACTION_LABELS: Record<AuditSubject, Record<string, string>> = {
  donations: {
    CREATE: "Donation recorded",
    UPDATE: "Donation edited",
    VOID: "Donation voided",
  },
  donors: { CREATE: "Donor added", UPDATE: "Donor edited" },
  expenses: {
    CREATE: "Expense recorded",
    UPDATE: "Expense edited",
    REQUEST_HO: "Expense sent to Head Office",
    APPROVE_LOCAL: "Expense approved",
    APPROVE_HO: "Expense approved",
    REJECT: "Expense rejected",
    VOID: "Expense voided",
  },
  transfers: {
    TRANSFER_SEND: "Money sent",
    TRANSFER_REQUEST: "Funds requested",
    TRANSFER_ASSIGN: "Request approved",
    TRANSFER_RECEIVE: "Money received",
    TRANSFER_REJECT: "Transfer rejected",
    TRANSFER_CORRECT: "Transfer corrected",
    TRANSFER_UNDO_RECEIVE: "Money marked as not arrived",
  },
  branches: { CREATE: "Branch added", UPDATE: "Branch edited" },
  users: {
    INVITE: "Person invited",
    UPDATE_PROFILE: "User edited",
    ASSIGN_ROLE: "Added to branch",
    REMOVE_ROLE: "Removed from branch",
  },
  funds: {
    SET_OPENING_BALANCE: "Opening balance set",
    SET_REFERENCE_RATE: "Reference rate changed",
  },
};

/** What happened, in a few words */
export function getActionLabel({
  subject,
  action,
  old_data,
  new_data,
}: AuditLog) {
  const wasSwitched =
    typeof new_data?.is_active === "boolean" &&
    !!old_data &&
    new_data.is_active !== old_data.is_active;
  if (wasSwitched) {
    if (subject === "donors") {
      return new_data.is_active ? "Donates again" : "Stopped donating";
    }
    const noun = subject === "users" ? "User" : "Branch";
    return `${noun} ${new_data.is_active ? "reactivated" : "deactivated"}`;
  }
  if (action === "ASSIGN_ROLE" && old_data) return "Role changed";
  // Nobody had been picked to send the money yet
  if (action === "TRANSFER_REJECT" && old_data?.status === "requested") {
    return "Request rejected";
  }

  return ACTION_LABELS[subject]?.[action] ?? action;
}

/** The record as the entry knows it, after the change */
function getRecord({ old_data, new_data }: AuditLog): Record<string, unknown> {
  return { ...old_data, ...new_data };
}

/** What it was done to: a donor, an expense, a route, a branch or a person */
export function getRecordName(log: AuditLog): string | null {
  const record = getRecord(log);

  switch (log.subject) {
    case "donations":
      return toText(record.donor_name);
    case "donors":
      return toText(record.name);
    case "expenses":
      return toText(record.title);
    case "transfers": {
      const receiver = log.to_branch_name ?? "Head Office";
      return record.amount_original
        ? `${log.from_branch_name ?? "Head Office"} → ${receiver}`
        : receiver;
    }
    case "funds":
      return log.branch_name ?? toText(record.currency);
    case "branches":
      return log.branch_name;
    case "users":
      return log.target_name;
    default:
      return null;
  }
}

export function getUserName({ user_name, user_email }: AuditLog) {
  return user_name || user_email || "Unknown";
}

/** null for entries that are not about money */
export function getAuditAmount(log: AuditLog): string | null {
  const record = getRecord(log);

  if (log.subject === "transfers") {
    if (log.action === "TRANSFER_RECEIVE") {
      return formatAmount(record.received_amount, log.received_currency);
    }
    return (
      formatAmount(record.amount_original, log.currency) ??
      formatAmount(record.requested_amount, log.received_currency)
    );
  }
  return formatAmount(record.amount, log.currency);
}

function toText(value: unknown): string | null {
  return value === null || value === undefined || value === ""
    ? null
    : String(value);
}

function formatAmount(value: unknown, currency: string | null) {
  if (typeof value !== "number") return null;
  return currency ? formatCurrency(value, currency) : String(value);
}

interface Field {
  label: string;
  /** Leave out for plain text */
  format?: (value: unknown, log: AuditLog, isOld: boolean) => string | null;
}

/** Older values that are no longer in the list are shown as they are */
const fromLabels =
  (labels: Record<string, string>): Field["format"] =>
  (value) =>
    labels[String(value)] ?? toText(value);

const REASON: Field = { label: "Reason" };
const ACTIVE: Field = {
  label: "Status",
  format: (value) => (value ? "Active" : "Inactive"),
};

/**
 * What to show for each subject, in order. Anything else in an entry, such as
 * ids and times, repeats what the entry already says or means nothing to people.
 */
const FIELDS: Record<AuditSubject, Record<string, Field>> = {
  donations: {
    donor_name: { label: "Donor" },
    amount: { label: "Amount", format: formatRecordAmount },
    donor_phone: { label: "Phone" },
    payment_method: {
      label: "Paid by",
      format: fromLabels(PAYMENT_METHOD_LABELS),
    },
    donation_date: { label: "Donation date", format: formatDay },
    covers_from: { label: "Pays from", format: formatFirstOfMonth },
    covers_to: { label: "Pays until", format: formatFirstOfMonth },
    // Older entries
    reason: REASON,
    void_reason: REASON,
  },
  donors: {
    name: { label: "Name" },
    phone: { label: "Phone" },
    branch_id: { label: "Donates to", format: formatNewBranch },
    is_active: ACTIVE,
  },
  expenses: {
    title: { label: "Expense" },
    amount: { label: "Amount", format: formatRecordAmount },
    category: {
      label: "Category",
      format: (value) => getCategoryLabel(String(value)),
    },
    fund_source: { label: "Paid from", format: fromLabels(FUND_SOURCE_LABELS) },
    expense_date: {
      label: "Expense date",
      format: formatDay,
    },
    description: { label: "Description" },
    status: { label: "Status", format: fromLabels(EXPENSE_STATUS_LABELS) },
    rejection_reason: REASON,
    void_reason: REASON,
  },
  transfers: {
    requested_amount: { label: "Asked for", format: formatReceivedAmount },
    amount_original: { label: "Sent", format: formatRecordAmount },
    received_amount: { label: "Received", format: formatReceivedAmount },
    notes: { label: "Notes" },
    rejection_reason: REASON,
  },
  branches: {
    name: { label: "Name" },
    country: { label: "Country" },
    currency_code: { label: "Currency" },
    description: { label: "Description" },
    is_active: ACTIVE,
  },
  users: {
    full_name: { label: "Name" },
    global_role: { label: "Account", format: fromLabels(GLOBAL_ROLE_LABELS) },
    branch_role: { label: "Role", format: fromLabels(BRANCH_ROLE_LABELS) },
    is_active: ACTIVE,
  },
  funds: {
    amount: { label: "Opening balance", format: formatRecordAmount },
    rate: {
      label: "Rate in rupees",
      format: (value) => formatAmount(value, "PKR"),
    },
  },
};

function formatFirstOfMonth(value: unknown) {
  return formatMonth(String(value));
}

/** Only for a move. The entry has just the new branch's name. */
function formatNewBranch(_value: unknown, log: AuditLog, isOld: boolean) {
  if (!log.old_data || log.new_data?.branch_id === undefined) return null;
  return isOld ? "Another branch" : log.branch_name;
}

function formatDay(value: unknown) {
  return formatDate(String(value));
}

function formatRecordAmount(value: unknown, log: AuditLog, isOld: boolean) {
  return formatAmount(value, isOld ? log.old_currency : log.currency);
}

function formatReceivedAmount(value: unknown, log: AuditLog) {
  return formatAmount(value, log.received_currency);
}

export interface AuditField {
  key: string;
  label: string;
  value: string;
  /** Before the change. null if it was empty. */
  oldValue: string | null;
}

/**
 * Splits an entry into what changed and the rest of the record. A new record
 * has no changes, only details.
 */
export function getAuditFields(log: AuditLog) {
  const { subject, old_data, new_data } = log;
  const changes: AuditField[] = [];
  const details: AuditField[] = [];

  for (const [key, { label, format = toText }] of Object.entries(
    FIELDS[subject] ?? {}
  )) {
    const show = (data: Record<string, unknown> | null, isOld: boolean) =>
      toText(data?.[key]) === null ? null : format(data![key], log, isOld);

    const oldValue = show(old_data, true);
    // Only what was sent is in new_data, and null there means it was cleared
    const isSent = !!new_data && new_data[key] !== undefined;
    const value = isSent ? show(new_data, false) : oldValue;

    if (old_data && isSent && value !== oldValue) {
      changes.push({ key, label, value: value ?? "Empty", oldValue });
    } else if (value !== null) {
      details.push({ key, label, value, oldValue: null });
    }
  }

  return { changes, details };
}
