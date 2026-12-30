import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { audited } from '../../common/audit/audited.js';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { BranchesService } from '../branches/branches.service.js';
import { User } from '../users/interfaces/user.interface.js';
import { CreateDonationDto } from './dto/create-donation.dto.js';
import { UpdateDonationDto } from './dto/update-donation.dto.js';
import { VoidDonationDto } from './dto/void-donation.dto.js';
import {
  Donation,
  Currency,
  DonationRaw,
} from './interfaces/donation.interface.js';
import { BranchRole } from '../users/enums/roles.enum.js';
import { checkRecordDate } from '../../common/lib/record-date.js';
import { searchIn } from '../../common/lib/search.js';
import { DonationFilterDto } from './dto/donation-filter.dto.js';
import { DonationStatus } from './enums/donation.enum.js';
import { DonationResponseDto } from './dto/response-donation.dto.js';

const MAX_MONTHS = 36;

@Injectable()
export class DonationsService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly permissionService: PermissionService,
    private readonly branchesService: BranchesService,
  ) {}

  private mapDonation(d: any): DonationResponseDto {
    return {
      id: d.id,
      donor_id: d.donor_id,
      donor_name: d.donor_name,
      donor_phone: d.donor_phone,

      amount: d.amount,
      currency: d.currency,

      branch_id: d.branch?.id ?? null,
      branch_name: d.branch?.name ?? 'Head Office',

      created_by: d.created_by?.id,
      created_by_name: d.created_by?.full_name,

      donation_date: d.donation_date,
      payment_method: d.payment_method,
      covers_from: d.covers_from,
      covers_to: d.covers_to,

      is_voided: d.is_voided,
      void_reason: d.void_reason,
      voided_at: d.voided_at,
      voided_by_name: d.voided_by?.full_name,

      created_at: d.created_at,
    };
  }

  private async getDonationOrThrow(id: string): Promise<Donation> {
    return this.supabase.single<Donation>(
      this.supabase.service.from('donations').select('*').eq('id', id).single(),
      `Donation with ID ${id} not found`,
    );
  }

  private checkEditLock(donation: Donation) {
    const lockTime = new Date(donation.edit_locked_at).getTime();
    const now = new Date().getTime();

    if (now > lockTime) {
      throw new ForbiddenException(
        'Edit window expired (7 days). Please void and recreate if necessary.',
      );
    }
  }

  async getActiveCurrencies(): Promise<Currency[]> {
    return this.supabase.query(
      this.supabase.service
        .from('currencies')
        .select('*')
        .eq('is_active', true)
        .order('code'),
    );
  }

  async createDonation(dto: CreateDonationDto, currentUser: User) {
    this.permissionService.checkHolderAccess(currentUser, dto.branch_id, [
      BranchRole.ADMIN,
      BranchRole.EDITOR,
    ]);
    checkRecordDate(dto.donation_date);
    this.checkCovers(dto);
    if (dto.branch_id) await this.branchesService.checkActive(dto.branch_id);

    const values = { ...dto, created_by: currentUser.id };
    const result = await this.supabase.service
      .from('donations')
      .insert(values)
      .setHeader(...audited(currentUser, 'donations', 'CREATE'))
      .select()
      .single();

    const saved = await this.supabase.findSaved<Donation>(
      'donations',
      result.error,
      values,
    );
    if (saved) return saved;
    const data = await this.supabase.single<Donation>(result);

    return data;
  }

  async findAllDonations(currentUser: User, filter: DonationFilterDto) {
    let query = this.supabase.service
      .from('donations')
      .select(
        `
      id, donor_id, donor_name, donor_phone, amount, currency, donation_date,
      payment_method, covers_from, covers_to,
      is_voided, void_reason, voided_at, created_at,

      branch:branches (
        id, name
      ),

      created_by:users!donations_created_by_fkey (
        id, full_name
      ),

      voided_by:users!donations_voided_by_fkey (
        full_name
      )
      `,
        { count: 'exact' },
      )
      .eq('is_voided', filter.status === DonationStatus.VOIDED);

    query = this.permissionService.applyVisibilityFilter(
      query,
      currentUser,
      filter.branch_id,
    );
    if (filter.head_office) query = query.is('branch_id', null);
    if (filter.from) query = query.gte('donation_date', filter.from);
    if (filter.to) query = query.lte('donation_date', filter.to);

    const search = searchIn(['donor_name', 'donor_phone'], filter.search);
    if (search) query = query.or(search);

    const result = await this.supabase.paginate<DonationRaw>(
      query
        .order('donation_date', { ascending: false })
        .order('created_at', { ascending: false }),
      filter,
    );

    return {
      ...result,
      data: result.data.map((d) => this.mapDonation(d)),
    };
  }

  async findOneDonation(id: string, currentUser: User) {
    const donation = await this.getDonationOrThrow(id);
    this.permissionService.checkHolderAccess(currentUser, donation.branch_id);

    return donation;
  }

  async update(id: string, dto: UpdateDonationDto, currentUser: User) {
    const donation = await this.getDonationOrThrow(id);
    this.permissionService.checkHolderAccess(currentUser, donation.branch_id, [
      BranchRole.ADMIN,
    ]);

    if (donation.is_voided) {
      throw new BadRequestException('Cannot update a voided donation');
    }

    this.checkEditLock(donation);
    checkRecordDate(dto.donation_date);
    this.checkCovers(dto);

    const data = await this.supabase.single<Donation>(
      this.supabase.service
        .from('donations')
        .update({
          ...dto,
          updated_at: new Date(),
        })
        .setHeader(...audited(currentUser, 'donations', 'UPDATE'))
        .eq('id', id)
        .select()
        .single(),
    );

    return data;
  }

  async void(id: string, dto: VoidDonationDto, currentUser: User) {
    const donation = await this.getDonationOrThrow(id);
    this.permissionService.checkHolderAccess(currentUser, donation.branch_id, [
      BranchRole.ADMIN,
    ]);

    if (donation.is_voided) {
      throw new BadRequestException('This donation is already voided');
    }

    return this.supabase.single<Donation>(
      this.supabase.service
        .from('donations')
        .update({
          is_voided: true,
          void_reason: dto.reason,
          voided_by: currentUser.id,
          voided_at: new Date(),
          updated_at: new Date(),
        })
        .setHeader(...audited(currentUser, 'donations', 'VOID'))
        .eq('id', id)
        .eq('is_voided', false)
        .select()
        .single(),
    );
  }

  /** The database checks that no month is paid twice */
  private checkCovers({ covers_from, covers_to }: UpdateDonationDto) {
    if (!covers_from && !covers_to) return;

    if (!covers_from || !covers_to || covers_to < covers_from) {
      throw new BadRequestException('Send the first and the last month');
    }
    const [from, to] = [covers_from, covers_to].map((month) => new Date(month));
    const months =
      (to.getUTCFullYear() - from.getUTCFullYear()) * 12 +
      (to.getUTCMonth() - from.getUTCMonth()) +
      1;
    if (months > MAX_MONTHS) {
      throw new BadRequestException(
        `A donation can pay for ${MAX_MONTHS} months at most`,
      );
    }
  }
}
