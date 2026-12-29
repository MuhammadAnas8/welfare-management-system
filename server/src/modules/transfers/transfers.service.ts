import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuditService } from '../../common/audit/audit.service.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { BranchRole } from '../users/enums/roles.enum.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  AssignTransferDto,
  ReceiveTransferDto,
  RejectTransferDto,
  RequestTransferDto,
  SendTransferDto,
} from './dto/transfer.dto.js';
import { TransferStatus } from './enums/transfer-status.enum.js';
import { Transfer } from './interfaces/transfer.interface.js';

const TABLE = 'donation_transfers';

/**
 * Moves money between branches and Head Office. A null branch is Head Office.
 * The database fills in the currencies and refuses to send money that isn't there.
 */
@Injectable()
export class TransfersService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly auditService: AuditService,
    private readonly permissionService: PermissionService,
  ) {}

  /** Branches send to Head Office. Only HO admins can send anywhere else. */
  async send(dto: SendTransferDto, currentUser: User): Promise<Transfer> {
    const { from_branch_id = null, to_branch_id = null, amount, notes } = dto;

    if (from_branch_id && !to_branch_id) {
      this.permissionService.checkBranchAccess(currentUser, from_branch_id, [
        BranchRole.ADMIN,
      ]);
    } else {
      this.checkHeadOffice(
        currentUser,
        'Only Head Office admins can send money to a branch',
      );
    }
    this.checkDifferent(from_branch_id, to_branch_id);
    if (to_branch_id) await this.checkActiveBranch(to_branch_id);

    return this.insert(
      {
        from_branch_id,
        to_branch_id,
        amount_original: amount,
        notes,
        status: TransferStatus.PENDING,
      },
      'TRANSFER_SEND',
      currentUser,
    );
  }

  async request(dto: RequestTransferDto, currentUser: User): Promise<Transfer> {
    this.permissionService.checkBranchAccess(currentUser, dto.branch_id, [
      BranchRole.ADMIN,
    ]);
    await this.checkActiveBranch(dto.branch_id);

    return this.insert(
      {
        to_branch_id: dto.branch_id,
        requested_amount: dto.amount,
        notes: dto.reason,
        status: TransferStatus.REQUESTED,
      },
      'TRANSFER_REQUEST',
      currentUser,
    );
  }

  /** Head Office picks who sends the money for a request */
  async assign(
    id: string,
    dto: AssignTransferDto,
    currentUser: User,
  ): Promise<Transfer> {
    this.checkHeadOffice(
      currentUser,
      'Only Head Office admins can approve a request',
    );
    const transfer = await this.getOrThrow(id);
    const from_branch_id = dto.from_branch_id ?? null;
    this.checkDifferent(from_branch_id, transfer.to_branch_id);

    return this.changeStatus(
      transfer,
      TransferStatus.REQUESTED,
      {
        from_branch_id,
        amount_original: dto.amount,
        status: TransferStatus.PENDING,
      },
      'TRANSFER_ASSIGN',
      currentUser,
    );
  }

  /** The receiver enters what really arrived, which sets the exchange rate */
  async receive(
    id: string,
    dto: ReceiveTransferDto,
    currentUser: User,
  ): Promise<Transfer> {
    const transfer = await this.getOrThrow(id);

    if (transfer.to_branch_id) {
      this.permissionService.checkBranchAccess(
        currentUser,
        transfer.to_branch_id,
        [BranchRole.ADMIN],
      );
    } else {
      this.checkHeadOffice(
        currentUser,
        'Only Head Office admins can confirm this transfer',
      );
    }

    return this.changeStatus(
      transfer,
      TransferStatus.PENDING,
      {
        received_amount: dto.received_amount,
        received_by: currentUser.id,
        received_at: new Date(),
        status: TransferStatus.RECEIVED,
      },
      'TRANSFER_RECEIVE',
      currentUser,
    );
  }

  /** Refuses a request, or returns money that never arrived to its sender */
  async reject(
    id: string,
    dto: RejectTransferDto,
    currentUser: User,
  ): Promise<Transfer> {
    const transfer = await this.getOrThrow(id);
    const isRequest = transfer.status === TransferStatus.REQUESTED;

    // A branch may take back its own request
    if (isRequest && transfer.to_branch_id) {
      this.permissionService.checkBranchAccess(
        currentUser,
        transfer.to_branch_id,
        [BranchRole.ADMIN],
      );
    } else {
      this.checkHeadOffice(
        currentUser,
        'Only Head Office admins can reject a transfer',
      );
    }

    return this.changeStatus(
      transfer,
      isRequest ? TransferStatus.REQUESTED : TransferStatus.PENDING,
      {
        rejection_reason: dto.reason,
        rejected_by: currentUser.id,
        rejected_at: new Date(),
        status: TransferStatus.REJECTED,
      },
      'TRANSFER_REJECT',
      currentUser,
    );
  }

  async findAll(
    currentUser: User,
    pagination: PaginationDto,
    branchId?: string,
  ) {
    let query = this.supabase.service.from(TABLE).select(
      `
        *,
        from_branch:branches!donation_transfers_from_branch_fkey (name),
        to_branch:branches!donation_transfers_to_branch_fkey (name),
        submitter:users!donation_transfers_submitted_by_fkey (full_name)
      `,
      { count: 'exact' },
    );

    if (branchId) {
      this.permissionService.checkBranchAccess(currentUser, branchId);
      query = this.involving(query, [branchId]);
    } else if (!this.permissionService.isGlobalAdmin(currentUser)) {
      query = this.involving(
        query,
        this.permissionService.getAuthorizedBranches(currentUser),
      );
    }

    const result = await this.supabase.paginate<any>(
      query.order('submitted_at', { ascending: false }),
      pagination,
    );

    return {
      ...result,
      data: result.data.map(({ from_branch, to_branch, submitter, ...row }) => ({
        ...row,
        from_branch_name: from_branch?.name ?? null,
        to_branch_name: to_branch?.name ?? null,
        submitted_by_name: submitter?.full_name,
      })),
    };
  }

  private involving(query: any, branchIds: string[]) {
    if (branchIds.length === 0) return query.in('to_branch_id', []);

    const list = branchIds.join(',');
    return query.or(`from_branch_id.in.(${list}),to_branch_id.in.(${list})`);
  }

  private checkHeadOffice(user: User, message: string) {
    if (!this.permissionService.isGlobalAdmin(user)) {
      throw new ForbiddenException(message);
    }
  }

  private checkDifferent(from: string | null, to: string | null) {
    if (from === to) {
      throw new BadRequestException('Money must go to a different place');
    }
  }

  private async checkActiveBranch(id: string) {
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

  private getOrThrow(id: string) {
    return this.supabase.single<Transfer>(
      this.supabase.service.from(TABLE).select('*').eq('id', id).single(),
      'Transfer not found',
    );
  }

  private async insert(
    values: Partial<Transfer>,
    action: string,
    currentUser: User,
  ) {
    const data = await this.supabase.single<Transfer>(
      this.supabase.service
        .from(TABLE)
        .insert({ ...values, submitted_by: currentUser.id })
        .select()
        .single(),
    );
    await this.auditService.log(currentUser, action, TABLE, data.id, values);
    return data;
  }

  /** Matching on the status stops two people from handling the same transfer */
  private async changeStatus(
    transfer: Transfer,
    expected: TransferStatus,
    values: object,
    action: string,
    currentUser: User,
  ) {
    const data = await this.supabase.query<Transfer | null>(
      this.supabase.service
        .from(TABLE)
        .update(values)
        .eq('id', transfer.id)
        .eq('status', expected)
        .select()
        .maybeSingle(),
    );
    if (!data) {
      throw new BadRequestException('This transfer has already been handled');
    }

    await this.auditService.log(
      currentUser,
      action,
      TABLE,
      transfer.id,
      values,
      transfer,
    );
    return data;
  }
}
