import { Injectable } from '@nestjs/common';
import { AuditService } from '../../common/audit/audit.service.js';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { BranchesService } from '../branches/branches.service.js';
import { CurrencyCode } from '../donations/enums/currency.enum.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  FundsSetupDto,
  ReferenceRateDto,
  SetOpeningBalanceDto,
} from './dto/funds.dto.js';

interface OpeningBalance {
  id: string;
  branch_id: string | null;
  amount: number;
}

interface ReferenceRate {
  id: string;
  currency: string;
  rate: number;
  updated_at: string;
}

/** What Head Office sets up once: money from before the app, and rates for estimates */
@Injectable()
export class FundsService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly auditService: AuditService,
    private readonly branchesService: BranchesService,
  ) {}

  async getSetup(): Promise<FundsSetupDto> {
    const db = this.supabase.service;
    const [balances, branches, rates] = await Promise.all([
      this.supabase.query<OpeningBalance[]>(
        db.from('opening_balances').select('id, branch_id, amount'),
      ),
      this.supabase.query<
        { id: string; name: string; currency_code: string }[]
      >(
        db
          .from('branches')
          .select('id, name, currency_code')
          .eq('is_active', true)
          .order('name'),
      ),
      this.supabase.query<(ReferenceRate & { details: { name: string } })[]>(
        db
          .from('reference_rates')
          .select('id, currency, rate, updated_at, details:currencies (name)')
          .order('currency'),
      ),
    ]);
    const getAmount = (branchId: string | null) =>
      balances.find(({ branch_id }) => branch_id === branchId)?.amount ?? 0;

    return {
      opening_balances: [
        {
          branch_id: null,
          name: 'Head Office',
          currency: 'PKR',
          amount: getAmount(null),
        },
        ...branches.map(({ id, name, currency_code }) => ({
          branch_id: id,
          name,
          currency: currency_code,
          amount: getAmount(id),
        })),
      ],
      reference_rates: rates.map(({ currency, rate, updated_at, details }) => ({
        currency,
        rate,
        updated_at,
        name: details.name,
      })),
    };
  }

  /** The database refuses to go below what has been spent already */
  async setOpeningBalance(
    { branch_id = undefined, amount }: SetOpeningBalanceDto,
    currentUser: User,
  ): Promise<FundsSetupDto> {
    const branchId = branch_id ?? null;
    if (branchId) await this.branchesService.checkActive(branchId);

    const table = () => this.supabase.service.from('opening_balances');
    const find = table().select('id, branch_id, amount');
    const current = await this.supabase.query<OpeningBalance | null>(
      (branchId
        ? find.eq('branch_id', branchId)
        : find.is('branch_id', null)
      ).maybeSingle(),
    );

    const values = {
      branch_id: branchId,
      amount,
      updated_by: currentUser.id,
      updated_at: new Date(),
    };
    const { id } = await this.supabase.single<{ id: string }>(
      (current
        ? table().update(values).eq('id', current.id)
        : table().insert(values)
      )
        .select('id')
        .single(),
    );

    await this.auditService.log(
      currentUser,
      'SET_OPENING_BALANCE',
      'opening_balances',
      id,
      { branch_id: branchId, amount },
      current && { branch_id: branchId, amount: current.amount },
    );
    return this.getSetup();
  }

  async setReferenceRate(
    currency: CurrencyCode,
    rate: number,
    currentUser: User,
  ): Promise<ReferenceRateDto[]> {
    const table = () => this.supabase.service.from('reference_rates');
    const current = await this.supabase.single<ReferenceRate>(
      table().select('*').eq('currency', currency).single(),
      'This currency has no reference rate',
    );

    await this.supabase.query(
      table()
        .update({
          rate,
          updated_by: currentUser.id,
          updated_at: new Date(),
        })
        .eq('id', current.id),
    );

    await this.auditService.log(
      currentUser,
      'SET_REFERENCE_RATE',
      'reference_rates',
      current.id,
      { currency, rate },
      { currency, rate: current.rate },
    );
    return (await this.getSetup()).reference_rates;
  }
}
