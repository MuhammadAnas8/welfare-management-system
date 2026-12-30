import { Injectable } from '@nestjs/common';
import { audited } from '../../common/audit/audited.js';
import { searchIn } from '../../common/lib/search.js';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { BranchesService } from '../branches/branches.service.js';
import { BranchRole } from '../users/enums/roles.enum.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  CreateDonorDto,
  DonorDetailsDto,
  DonorDonationDto,
  DonorFilterDto,
  DonorResponseDto,
  DonorStatus,
  UpdateDonorDto,
} from './dto/donor.dto.js';

/** Donors with what they paid. A view, so it can only be read. */
const SUMMARIES = 'donor_summaries';

const RECORDERS = [BranchRole.ADMIN, BranchRole.EDITOR];

/** This month in Pakistan, as its first day */
const getThisMonth = () =>
  new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString().slice(0, 8) + '01';

@Injectable()
export class DonorsService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly permissionService: PermissionService,
    private readonly branchesService: BranchesService,
  ) {}

  async findAll(filter: DonorFilterDto, currentUser: User) {
    let query = this.permissionService.applyVisibilityFilter(
      this.supabase.service.from(SUMMARIES).select('*', { count: 'exact' }),
      currentUser,
      filter.branch_id,
    );
    if (filter.head_office) query = query.is('branch_id', null);

    if (filter.status !== DonorStatus.ALL) {
      query = query.eq('is_active', filter.status !== DonorStatus.INACTIVE);
    }
    if (filter.status === DonorStatus.DUE) {
      query = query.lt('paid_until', getThisMonth());
    } else if (filter.status === DonorStatus.PAID) {
      query = query.gte('paid_until', getThisMonth());
    } else if (filter.status === DonorStatus.ONE_TIME) {
      query = query.is('paid_until', null);
    }

    const search = searchIn(['name', 'phone'], filter.search);
    if (search) query = query.or(search);

    return this.supabase.paginate<DonorResponseDto>(
      query.order('name').order('id'),
      filter,
    );
  }

  async findOne(id: string, currentUser: User): Promise<DonorDetailsDto> {
    const donor = await this.getOrThrow(id);
    this.permissionService.checkHolderAccess(currentUser, donor.branch_id);

    const donations = await this.supabase.query<
      (Omit<DonorDonationDto, 'branch_name'> & {
        branch: { name: string } | null;
      })[]
    >(
      this.supabase.service
        .from('donations')
        .select(
          'id, amount, currency, donation_date, covers_from, covers_to, branch:branches (name)',
        )
        .eq('donor_id', id)
        .eq('is_voided', false)
        .order('donation_date', { ascending: false })
        .order('created_at', { ascending: false }),
    );
    return {
      ...donor,
      donations: donations.map(({ branch, ...donation }) => ({
        ...donation,
        branch_name: branch?.name ?? 'Head Office',
      })),
    };
  }

  async create(
    dto: CreateDonorDto,
    currentUser: User,
  ): Promise<DonorResponseDto> {
    await this.checkCanKeep(dto.branch_id, currentUser);

    const values = { ...dto, created_by: currentUser.id };
    const result = await this.supabase.service
      .from('donors')
      .insert(values)
      .setHeader(...audited(currentUser, 'donors', 'CREATE'))
      .select('id')
      .single();

    const saved =
      (await this.supabase.findSaved<{ id: string }>(
        'donors',
        result.error,
        values,
      )) ?? (await this.supabase.single<{ id: string }>(result));
    return this.getOrThrow(saved.id);
  }

  /** The database copies a new name to the donations */
  async update(
    id: string,
    dto: UpdateDonorDto,
    currentUser: User,
  ): Promise<DonorResponseDto> {
    const donor = await this.getOrThrow(id);
    this.permissionService.checkHolderAccess(
      currentUser,
      donor.branch_id,
      RECORDERS,
    );
    if (dto.branch_id !== undefined && dto.branch_id !== donor.branch_id) {
      await this.checkCanKeep(dto.branch_id, currentUser);
    }

    await this.supabase.query(
      this.supabase.service
        .from('donors')
        .update({ ...dto, updated_at: new Date() })
        .setHeader(...audited(currentUser, 'donors', 'UPDATE'))
        .eq('id', id),
    );
    return this.getOrThrow(id);
  }

  private async checkCanKeep(
    branchId: string | null | undefined,
    currentUser: User,
  ) {
    this.permissionService.checkHolderAccess(currentUser, branchId, RECORDERS);
    if (branchId) await this.branchesService.checkActive(branchId);
  }

  private getOrThrow(id: string): Promise<DonorResponseDto> {
    return this.supabase.single<DonorResponseDto>(
      this.supabase.service.from(SUMMARIES).select('*').eq('id', id).single(),
      'Donor not found',
    );
  }
}
