import { User } from '../../modules/users/interfaces/user.interface.js';

/** Tables with an audit trigger */
export type AuditedTable =
  | 'donations'
  | 'donors'
  | 'expenses'
  | 'donation_transfers'
  | 'branches'
  | 'users'
  | 'user_branch_roles'
  | 'opening_balances'
  | 'reference_rates';

/**
 * Add it to every insert, update and delete: `.setHeader(...audited(user,
 * 'donations', 'CREATE'))`. The database reads it and writes the audit entry in
 * the same transaction, so a change is never saved without its entry.
 */
export function audited(
  user: User,
  table: AuditedTable,
  ...actions: string[]
): [name: string, value: string] {
  return ['x-audit', JSON.stringify({ user: user.id, table, actions })];
}
