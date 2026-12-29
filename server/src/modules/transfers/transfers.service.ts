import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuditService } from '../../common/audit/audit.service.js';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { BranchesService } from '../branches/branches.service.js';
import { BranchRole } from '../users/enums/roles.enum.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  AssignTransferDto,
  CorrectTransferDto,
  ReceiveTransferDto,
  RejectTransferDto,
  RequestTransferDto,
  SendTransferDto,
} from './dto/transfer.dto.js';
import { TO_CONFIRM, TransferFilterDto } from './dto/transfer-filter.dto.js';
import { TransferStatus } from './enums/transfer-status.enum.js';
import { Transfer } from './interfaces/transfer.interface.js';

const TABLE = 'donation_transfers';

/** For correcting a received transfer. The database has the same rule. */
const EDIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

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
    private readonly branchesService: BranchesService,
  ) {}

  /** Branches send to Head Office. Only HO admins can send anywhere else. */
  async send(dto: SendTransferDto, currentUser: User): Promise<Transfer> {
    const {
      id,
      from_branch_id = null,
      to_branch_id = null,
      amount,
      notes,
    } = dto;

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
    if (to_branch_id) {
      await this.branchesService.checkActive(to_branch_id);
      await this.checkCanBeConfirmed(to_branch_id);
    }

    return this.insert(
      {
        id,
        from_branch_id,
        to_branch_id,
        amount_original: amount,
        notes,
      },
      TransferStatus.PENDING,
      'TRANSFER_SEND',
      currentUser,
    );
  }

  async request(dto: RequestTransferDto, currentUser: User): Promise<Transfer> {
    this.permissionService.checkBranchAccess(currentUser, dto.branch_id, [
      BranchRole.ADMIN,
    ]);
    await this.branchesService.checkActive(dto.branch_id);

    return this.insert(
      {
        id: dto.id,
        to_branch_id: dto.branch_id,
        requested_amount: dto.amount,
        notes: dto.reason,
      },
      TransferStatus.REQUESTED,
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
    if (transfer.to_branch_id) {
      await this.checkCanBeConfirmed(transfer.to_branch_id);
    }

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
    this.checkReceiver(transfer, currentUser);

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

  /**
   * For typing mistakes. Each side corrects its own amount: nobody but the
   * receiver changes what arrived. The database checks both balances again.
   */
  async correct(
    id: string,
    { amount, received_amount }: CorrectTransferDto,
    currentUser: User,
  ): Promise<Transfer> {
    const transfer = await this.getOrThrow(id);
    const { status } = transfer;

    if (
      status !== TransferStatus.PENDING &&
      status !== TransferStatus.RECEIVED
    ) {
      throw new BadRequestException(
        'Only money that was sent can be corrected',
      );
    }
    if (amount === undefined && received_amount === undefined) {
      throw new BadRequestException('Enter the right amount');
    }
    if (amount !== undefined) {
      this.permissionService.checkHolderAccess(
        currentUser,
        transfer.from_branch_id,
        [BranchRole.ADMIN],
      );
    }
    if (received_amount !== undefined) {
      this.checkReceiver(transfer, currentUser);
      if (status !== TransferStatus.RECEIVED) {
        throw new BadRequestException('Confirm that the money arrived first');
      }
    }
    this.checkEditWindow(transfer);

    return this.changeStatus(
      transfer,
      status,
      {
        ...(amount !== undefined && { amount_original: amount }),
        ...(received_amount !== undefined && { received_amount }),
      },
      'TRANSFER_CORRECT',
      currentUser,
    );
  }

  /** For money that was confirmed but never came. It is on the way again. */
  async undoReceive(id: string, currentUser: User): Promise<Transfer> {
    const transfer = await this.getOrThrow(id);
    this.checkReceiver(transfer, currentUser);
    this.checkEditWindow(transfer);

    return this.changeStatus(
      transfer,
      TransferStatus.RECEIVED,
      {
        status: TransferStatus.PENDING,
        received_amount: null,
        received_by: null,
        received_at: null,
      },
      'TRANSFER_UNDO_RECEIVE',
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

  async findAll(currentUser: User, filter: TransferFilterDto) {
    const { branch_id: branchId, status } = filter;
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

    if (status === TO_CONFIRM) {
      const confirms = this.permissionService
        .getAdminBranches(currentUser)
        .map((id) => `to_branch_id.eq.${id}`);
      if (this.permissionService.isGlobalAdmin(currentUser)) {
        confirms.push('to_branch_id.is.null');
      }
      query = query.eq('status', TransferStatus.PENDING);
      query =
        confirms.length > 0
          ? query.or(confirms.join(','))
          : query.in('to_branch_id', []);
    } else if (status) {
      query = query.eq('status', status);
    }

    const result = await this.supabase.paginate<any>(
      query.order('submitted_at', { ascending: false }),
      filter,
    );

    return {
      ...result,
      data: result.data.map(
        ({ from_branch, to_branch, submitter, ...row }) => ({
          ...row,
          from_branch_name: from_branch?.name ?? null,
          to_branch_name: to_branch?.name ?? null,
          submitted_by_name: submitter?.full_name,
        }),
      ),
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

  private checkReceiver(transfer: Transfer, user: User) {
    const { to_branch_id } = transfer;
    if (this.permissionService.canConfirmMoney(user, to_branch_id)) return;

    throw new ForbiddenException(
      to_branch_id
        ? 'Only an admin of the receiving branch can confirm what arrived'
        : 'Only Head Office admins can confirm this transfer',
    );
  }

  /** Money sent to a branch without an admin would be on the way forever */
  private async checkCanBeConfirmed(branchId: string) {
    const admins = await this.supabase.query<unknown[]>(
      this.supabase.service
        .from('user_branch_roles')
        .select(
          'id, user:users!user_branch_roles_user_id_fkey!inner (is_active)',
        )
        .eq('branch_id', branchId)
        .eq('branch_role', BranchRole.ADMIN)
        .eq('user.is_active', true)
        .limit(1),
    );
    if (admins.length === 0) {
      throw new BadRequestException(
        'The receiving branch has no admin to confirm the money. Add one in Users first.',
      );
    }
  }

  /** Nothing is final until the money arrives. After that there are 7 days. */
  private checkEditWindow({ received_at }: Transfer) {
    if (
      received_at &&
      Date.now() > new Date(received_at).getTime() + EDIT_WINDOW_MS
    ) {
      throw new BadRequestException(
        "This transfer was received more than 7 days ago, so it can't change",
      );
    }
  }

  private checkDifferent(from: string | null, to: string | null) {
    if (from === to) {
      throw new BadRequestException('Money must go to a different place');
    }
  }

  private getOrThrow(id: string) {
    return this.supabase.single<Transfer>(
      this.supabase.service.from(TABLE).select('*').eq('id', id).single(),
      'Transfer not found',
    );
  }

  private async insert(
    form: Partial<Transfer>,
    status: TransferStatus,
    action: string,
    currentUser: User,
  ) {
    const values = { ...form, submitted_by: currentUser.id };
    const result = await this.supabase.service
      .from(TABLE)
      .insert({ ...values, status })
      .select()
      .single();

    const saved = await this.supabase.findSaved<Transfer>(
      TABLE,
      result.error,
      values,
    );
    if (saved) return saved;
    const data = await this.supabase.single<Transfer>(result);

    await this.auditService.log(currentUser, action, TABLE, data.id, {
      ...form,
      status,
    });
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
