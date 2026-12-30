import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { searchIn } from '../../common/lib/search.js';
import { FundSource } from '../expenses/enums/expense.enum.js';
import { AuditLogFilterDto, AuditSubject } from './dto/audit-log-filter.dto.js';
import { AuditLogResponseDto } from './dto/audit-log-response.dto.js';

/** The tables behind each subject */
const TABLES: Record<AuditSubject, string[]> = {
  [AuditSubject.DONATIONS]: ['donations'],
  [AuditSubject.DONORS]: ['donors'],
  [AuditSubject.EXPENSES]: ['expenses'],
  [AuditSubject.TRANSFERS]: ['donation_transfers'],
  [AuditSubject.BRANCHES]: ['branches'],
  [AuditSubject.USERS]: ['users', 'user_branch_roles'],
  [AuditSubject.FUNDS]: ['opening_balances', 'reference_rates'],
};

/** Without a branch, these belong to Head Office */
const HELD_BY_HEAD_OFFICE = ['donations', 'donors', 'opening_balances'];

const HEAD_OFFICE_CURRENCY = 'PKR';

/** The fields used here. Entries have many more. */
interface Data extends Record<string, unknown> {
  from_branch_id?: string | null;
  to_branch_id?: string | null;
  currency?: string;
  fund_source?: string;
  target_user_id?: string;
  user_id?: string;
}

interface AuditLogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
  branch_id: string | null;
  old_data: Data | null;
  new_data: Data | null;
  actor: { full_name: string | null; email: string } | null;
}

interface Names {
  branches: Map<string, { name: string; currency_code: string }>;
  users: Map<string, string>;
}

/** Reads what the audit triggers in the database write */
@Injectable()
export class AuditLogsService {
  constructor(private readonly supabase: SupabaseService) {}

  async findAll(filter: AuditLogFilterDto) {
    const search = searchIn(['full_name', 'email'], filter.search);

    let query = this.supabase.service.from('audit_logs').select(
      // Without !inner, entries by other people would stay, but without a name
      `id, action, entity_type, entity_id, created_at, branch_id, old_data, new_data,
       actor:users!audit_logs_user_id_fkey${search ? '!inner' : ''} (full_name, email)`,
      { count: 'exact' },
    );

    if (filter.subject) {
      query = query.in('entity_type', TABLES[filter.subject]);
    }
    if (filter.branch_id) {
      query = query.or(this.involvesBranch(filter.branch_id));
    }
    if (search) {
      query = query.or(search, { referencedTable: 'actor' });
    }
    if (filter.day) {
      // Pakistan has no daylight saving time
      query = query
        .gte('created_at', `${filter.day}T00:00:00+05:00`)
        .lte('created_at', `${filter.day}T23:59:59.999999+05:00`);
    }

    const result = await this.supabase.paginate<AuditLogRow>(
      query.order('created_at', { ascending: false }).order('id'),
      filter,
    );
    const names = await this.getNames(result.data);

    return {
      ...result,
      data: result.data.map((row) => this.mapLog(row, names)),
    };
  }

  /** Transfers have no branch_id, and a branch's own entries have it as the entity */
  private involvesBranch(id: string) {
    return [
      `branch_id.eq.${id}`,
      `and(entity_type.eq.branches,entity_id.eq.${id})`,
      ...['old_data', 'new_data'].flatMap((data) => [
        `${data}->>from_branch_id.eq.${id}`,
        `${data}->>to_branch_id.eq.${id}`,
      ]),
    ].join(',');
  }

  /** Entries store ids. These are the current names, also for older entries. */
  private async getNames(rows: AuditLogRow[]): Promise<Names> {
    const branchIds = new Set<string>();
    const userIds = new Set<string>();

    for (const row of rows) {
      const record = this.getRecord(row);
      const branches = [
        this.getBranchId(row),
        record.from_branch_id,
        record.to_branch_id,
      ];
      for (const id of branches) if (id) branchIds.add(id);

      const target = this.getTargetId(row);
      if (target) userIds.add(target);
    }

    const db = this.supabase.service;
    const [branches, users] = await Promise.all([
      branchIds.size
        ? this.supabase.query<
            { id: string; name: string; currency_code: string }[]
          >(
            db
              .from('branches')
              .select('id, name, currency_code')
              .in('id', [...branchIds]),
          )
        : [],
      userIds.size
        ? this.supabase.query<
            { id: string; full_name: string | null; email: string }[]
          >(
            db
              .from('users')
              .select('id, full_name, email')
              .in('id', [...userIds]),
          )
        : [],
    ]);

    return {
      branches: new Map(branches.map((branch) => [branch.id, branch])),
      users: new Map(users.map((u) => [u.id, u.full_name || u.email])),
    };
  }

  private mapLog(row: AuditLogRow, names: Names): AuditLogResponseDto {
    const { old_data, new_data } = row;
    const record = this.getRecord(row);
    const getBranch = (id?: string | null) =>
      id ? names.branches.get(id) : undefined;
    const isTransfer = row.entity_type === 'donation_transfers';
    const isHeadOfficeRecord =
      !row.branch_id && HELD_BY_HEAD_OFFICE.includes(row.entity_type);

    // Entries that only have new data often leave the currency out
    const getCurrency = (data: Data, own?: string): string | null => {
      if (own) return own;
      const branchId = isTransfer ? data.from_branch_id : row.branch_id;
      const isHeadOffice = isTransfer
        ? !branchId
        : isHeadOfficeRecord || data.fund_source === FundSource.HO;
      return isHeadOffice
        ? HEAD_OFFICE_CURRENCY
        : (getBranch(branchId)?.currency_code ?? null);
    };

    return {
      id: row.id,
      action: row.action,
      subject:
        Object.values(AuditSubject).find((subject) =>
          TABLES[subject].includes(row.entity_type),
        ) ?? row.entity_type,
      entity_id: row.entity_id,
      created_at: row.created_at,
      user_name: row.actor?.full_name ?? null,
      user_email: row.actor?.email ?? null,
      branch_name:
        getBranch(this.getBranchId(row))?.name ??
        (isHeadOfficeRecord ? 'Head Office' : null),
      from_branch_name: getBranch(record.from_branch_id)?.name ?? null,
      to_branch_name: getBranch(record.to_branch_id)?.name ?? null,
      target_name: names.users.get(this.getTargetId(row) ?? '') ?? null,
      currency: getCurrency(
        record,
        new_data?.currency ??
          // A change of who pays also changes the currency
          (new_data?.fund_source ? undefined : old_data?.currency),
      ),
      old_currency: old_data && getCurrency(old_data, old_data.currency),
      received_currency: isTransfer
        ? (getBranch(record.to_branch_id)?.currency_code ??
          HEAD_OFFICE_CURRENCY)
        : null,
      old_data,
      new_data,
    };
  }

  /** The record after the change, as far as the entry knows it */
  private getRecord({ old_data, new_data }: AuditLogRow): Data {
    return { ...old_data, ...new_data };
  }

  private getBranchId(row: AuditLogRow): string | null {
    return row.entity_type === 'branches' ? row.entity_id : row.branch_id;
  }

  /** The user who was changed, or whose role was */
  private getTargetId(row: AuditLogRow): string | null {
    if (row.entity_type === 'users') return row.entity_id;
    if (row.entity_type !== 'user_branch_roles') return null;
    // Older entries have it as target_user_id
    return (
      row.new_data?.target_user_id ??
      row.new_data?.user_id ??
      row.old_data?.user_id ??
      null
    );
  }
}
