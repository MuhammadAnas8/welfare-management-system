import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { AuditService } from '../../common/audit/audit.service.js';
import { CreateBranchDto } from './dto/create-branch.dto.js';
import { UpdateBranchDto } from './dto/update-branch.dto.js';
import { User, Branch } from '../users/interfaces/user.interface.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { BranchResponseDto } from './dto/branch-response.dto.js';

const UNIQUE_VIOLATION = '23505';

/** Columns that can be left out of a change, but not emptied */
const REQUIRED_FIELDS = [
  'name',
  'country',
  'currency_code',
  'is_active',
] as const;

@Injectable()
export class BranchesService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly auditService: AuditService,
  ) {}

  private mapBranch(b: any): BranchResponseDto {
    return {
      id: b.id,
      name: b.name,
      country: b.country,
      currency_code: b.currency_code,
      description: b.description,
      is_active: b.is_active,
      created_by: b.created_by_user?.id || b.created_by,
      created_by_name: b.created_by_user?.full_name,
      created_at: b.created_at,
      updated_at: b.updated_at,
    };
  }

  private async save(query: PromiseLike<any>): Promise<Branch> {
    const result = await query;
    if (result.error?.code === UNIQUE_VIOLATION) {
      throw new ConflictException('A branch with this name already exists');
    }
    return this.supabase.single<Branch>(result);
  }

  /** Inactive branches keep their records but can't get new ones */
  async checkActive(id: string): Promise<void> {
    const branch = await this.supabase.single<{ is_active: boolean }>(
      this.supabase.service
        .from('branches')
        .select('is_active')
        .eq('id', id)
        .single(),
      'Branch not found',
    );
    if (!branch.is_active) {
      throw new BadRequestException('This branch is not active');
    }
  }

  /** Money left in an inactive branch could not be sent anywhere */
  private async checkCanDeactivate(id: string): Promise<void> {
    const db = this.supabase.service;
    const [transfers, expenses, balance] = await Promise.all([
      this.supabase.query<unknown[]>(
        db
          .from('donation_transfers')
          .select('id')
          .in('status', ['requested', 'pending'])
          .or(`from_branch_id.eq.${id},to_branch_id.eq.${id}`)
          .limit(1),
      ),
      this.supabase.query<unknown[]>(
        db
          .from('expenses')
          .select('id')
          .eq('branch_id', id)
          .eq('is_voided', false)
          .in('status', ['draft', 'pending'])
          .limit(1),
      ),
      this.supabase.query<number>(
        db.rpc('get_branch_balance', { p_branch_id: id }),
      ),
    ]);

    if (transfers.length > 0) {
      throw new BadRequestException(
        "Finish or reject this branch's open transfers first",
      );
    }
    if (expenses.length > 0) {
      throw new BadRequestException(
        "Approve, reject or void this branch's waiting expenses first",
      );
    }
    if (balance > 0) {
      throw new BadRequestException(
        'This branch still has money. Send it to Head Office first.',
      );
    }
  }

  async findAll(pagination: PaginationDto) {
    const query = this.supabase.service
      .from('branches')
      .select(
        `
        *,
        created_by_user:users!branches_created_by_fkey (
          id, full_name
        )
      `,
        { count: 'exact' },
      );

    const result = await this.supabase.paginate<any>(
      query.order('name'),
      pagination,
    );

    return {
      ...result,
      data: result.data.map((b) => this.mapBranch(b)),
    };
  }

  async findOne(id: string): Promise<BranchResponseDto> {
    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('branches')
        .select(
          `
          *,
          created_by_user:users!branches_created_by_fkey (
            id, full_name
          )
        `,
        )
        .eq('id', id)
        .single(),
    );
    return this.mapBranch(data);
  }

  async create(dto: CreateBranchDto, currentUser: User): Promise<BranchResponseDto> {
    const data = await this.save(
      this.supabase.service
        .from('branches')
        .insert({
          ...dto,
          created_by: currentUser.id,
        })
        .select()
        .single(),
    );

    await this.auditService.log(
      currentUser,
      'CREATE',
      'branches',
      data.id,
      dto,
    );

    return this.findOne(data.id);
  }

  async update(id: string, dto: UpdateBranchDto, currentUser: User): Promise<BranchResponseDto> {
    if (REQUIRED_FIELDS.some((field) => dto[field] === null)) {
      throw new BadRequestException('Only the description can be empty');
    }

    const oldData = await this.findOne(id);
    if (dto.is_active === false && oldData.is_active) {
      await this.checkCanDeactivate(id);
    }

    const data = await this.save(
      this.supabase.service
        .from('branches')
        .update({
          ...dto,
          updated_at: new Date(),
        })
        .eq('id', id)
        .select()
        .single(),
    );

    await this.auditService.log(
      currentUser,
      'UPDATE',
      'branches',
      id,
      dto,
      oldData,
    );

    return this.findOne(data.id);
  }
}
