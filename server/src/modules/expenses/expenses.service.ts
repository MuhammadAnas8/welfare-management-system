import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { AuditService } from '../../common/audit/audit.service.js';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { BranchesService } from '../branches/branches.service.js';
import { User } from '../users/interfaces/user.interface.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { UpdateExpenseDto } from './dto/update-expense.dto.js';
import { RejectExpenseDto } from './dto/reject-expense.dto.js';
import { VoidExpenseDto } from './dto/void-expense.dto.js';
import {
  ExpenseCategory,
  ExpenseStatus,
  FundSource,
} from './enums/expense.enum.js';
import { Expense } from './interfaces/expense.interface.js';
import { BranchRole } from '../users/enums/roles.enum.js';
import { ExpenseFilterDto } from './dto/expense-filter.dto.js';
import { ExpenseResponseDto } from './dto/expense-response.dto.js';

const WITH_NAMES = `
  *,
  branch:branches (name),
  creator:users!expenses_created_by_fkey (full_name),
  approver:users!expenses_approved_by_fkey (full_name)
`;

const UNIQUE_VIOLATION = '23505';
const MAX_NUMBER_ATTEMPTS = 5;

@Injectable()
export class ExpensesService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly auditService: AuditService,
    private readonly permissionService: PermissionService,
    private readonly branchesService: BranchesService,
  ) {}

  private mapExpense(e: any): ExpenseResponseDto {
    return {
      id: e.id,
      expense_number: e.expense_number,
      branch_id: e.branch_id,
      branch_name: e.branch?.name,
      created_by: e.created_by,
      created_by_name: e.creator?.full_name,
      approved_by: e.approved_by,
      approved_by_name: e.approver?.full_name,
      title: e.title,
      description: e.description,
      category: e.category,
      amount: e.amount,
      currency: e.currency,
      fund_source: e.fund_source,
      status: e.status,
      expense_date: e.expense_date,
      approved_at: e.approved_at,
      rejected_at: e.rejected_at,
      rejection_reason: e.rejection_reason,
      is_voided: e.is_voided,
      void_reason: e.void_reason,
      voided_at: e.voided_at,
      created_at: e.created_at,
      updated_at: e.updated_at,
    };
  }

  private async getExpenseOrThrow(id: string): Promise<Expense> {
    return this.supabase.single<Expense>(
      this.supabase.service.from('expenses').select('*').eq('id', id).single(),
      `Expense with ID ${id} not found`,
    );
  }

  /**
   * Numbers come from counting rows, so two expenses saved at the same moment
   * can get the same one. The database refuses the second, which tries the next.
   */
  private async insertWithNumber(values: object): Promise<any> {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let sequence = 0;

    for (let attempt = 1; ; attempt++) {
      const { count } = await this.supabase.service
        .from('expenses')
        .select('*', { count: 'exact', head: true });
      sequence = Math.max((count ?? 0) + 1, sequence + 1);

      const result = await this.supabase.service
        .from('expenses')
        .insert({
          ...values,
          expense_number: `EXP-${datePart}-${sequence.toString().padStart(4, '0')}`,
        })
        .select(WITH_NAMES)
        .single();

      if (
        result.error?.code !== UNIQUE_VIOLATION ||
        attempt === MAX_NUMBER_ATTEMPTS
      ) {
        return this.supabase.single<any>(result);
      }
    }
  }

  /** Saves only if nobody else has changed the status or voided it meanwhile */
  private async saveChanges(
    expense: Expense,
    values: object,
    action: string,
    currentUser: User,
  ): Promise<ExpenseResponseDto> {
    const data = await this.supabase.query<any>(
      this.supabase.service
        .from('expenses')
        .update(values)
        .eq('id', expense.id)
        .eq('status', expense.status)
        .eq('is_voided', false)
        .select(WITH_NAMES)
        .maybeSingle(),
    );
    if (!data) {
      throw new BadRequestException(
        'Someone else has just changed this expense. Check it and try again.',
      );
    }

    await this.auditService.log(
      currentUser,
      action,
      'expenses',
      expense.id,
      values,
      expense,
    );
    return this.mapExpense(data);
  }

  private checkStatus(
    expense: Expense,
    expected: ExpenseStatus,
    message: string,
  ) {
    this.checkNotVoided(expense);
    if (expense.status !== expected) throw new BadRequestException(message);
  }

  private checkNotVoided(expense: Expense) {
    if (expense.is_voided) {
      throw new BadRequestException('This expense has been voided');
    }
  }

  private checkDetails(details: {
    category: string;
    description?: string | null;
    expense_date?: string;
  }) {
    if (
      details.category === String(ExpenseCategory.OTHER) &&
      !details.description?.trim()
    ) {
      throw new BadRequestException(
        "Describe the expense when the category is 'Other'",
      );
    }

    // It can already be tomorrow for the user, but nowhere is more than UTC+14
    const latestDate = new Date(Date.now() + 14 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    if (
      details.expense_date &&
      details.expense_date.slice(0, 10) > latestDate
    ) {
      throw new BadRequestException('The date cannot be in the future');
    }
  }

  /** Saving takes an expense as far as the user is allowed to take it */
  private getFirstStatus(dto: CreateExpenseDto, user: User): ExpenseStatus {
    if (this.permissionService.isGlobalAdmin(user)) {
      return ExpenseStatus.APPROVED;
    }
    const isBranchAdmin = this.permissionService.hasBranchPermission(
      user,
      dto.branch_id,
      [BranchRole.ADMIN],
    );
    if (!isBranchAdmin) return ExpenseStatus.DRAFT;

    return dto.fund_source === FundSource.LOCAL
      ? ExpenseStatus.APPROVED
      : ExpenseStatus.PENDING;
  }

  private approval(user: User) {
    return {
      status: ExpenseStatus.APPROVED,
      approved_by: user.id,
      approved_at: new Date(),
    };
  }

  // --- Core CRUD ---

  async create(
    dto: CreateExpenseDto,
    currentUser: User,
  ): Promise<ExpenseResponseDto> {
    this.permissionService.checkBranchAccess(currentUser, dto.branch_id, [
      BranchRole.ADMIN,
      BranchRole.EDITOR,
    ]);
    await this.branchesService.checkActive(dto.branch_id);
    this.checkDetails(dto);

    const status = this.getFirstStatus(dto, currentUser);
    const progress =
      status === ExpenseStatus.APPROVED
        ? this.approval(currentUser)
        : { status };

    // The database checks the balance of an approved expense as it saves
    const data = await this.insertWithNumber({
      ...dto,
      ...progress,
      created_by: currentUser.id,
    });

    await this.auditService.log(
      currentUser,
      'CREATE',
      'expenses',
      data.id,
      dto,
    );
    if (status !== ExpenseStatus.DRAFT) {
      const approveAction =
        dto.fund_source === FundSource.LOCAL ? 'APPROVE_LOCAL' : 'APPROVE_HO';
      await this.auditService.log(
        currentUser,
        status === ExpenseStatus.APPROVED ? approveAction : 'REQUEST_HO',
        'expenses',
        data.id,
        progress,
        // As it was saved a moment ago, so the entry says what was approved
        { ...dto, status: ExpenseStatus.DRAFT },
      );
    }
    return this.mapExpense(data);
  }

  async findAll(currentUser: User, filter: ExpenseFilterDto) {
    let query = this.supabase.service
      .from('expenses')
      .select(WITH_NAMES, { count: 'exact' })
      .eq('is_voided', false);

    if (filter.status) query = query.eq('status', filter.status);

    query = this.permissionService.applyVisibilityFilter(
      query,
      currentUser,
      filter.branch_id,
    );

    const result = await this.supabase.paginate<any>(
      query.order('created_at', { ascending: false }),
      filter,
    );

    return {
      ...result,
      data: result.data.map((e) => this.mapExpense(e)),
    };
  }

  async findOne(id: string, currentUser: User): Promise<ExpenseResponseDto> {
    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('expenses')
        .select(WITH_NAMES)
        .eq('id', id)
        .single(),
      `Expense with ID ${id} not found`,
    );

    this.permissionService.checkBranchAccess(currentUser, data.branch_id);
    return this.mapExpense(data);
  }

  async update(
    id: string,
    dto: UpdateExpenseDto,
    currentUser: User,
  ): Promise<ExpenseResponseDto> {
    const expense = await this.getExpenseOrThrow(id);
    this.permissionService.checkBranchAccess(currentUser, expense.branch_id, [
      BranchRole.ADMIN,
      BranchRole.EDITOR,
    ]);

    // Moving the expense needs the same access on the destination branch
    if (dto.branch_id && dto.branch_id !== expense.branch_id) {
      this.permissionService.checkBranchAccess(currentUser, dto.branch_id, [
        BranchRole.ADMIN,
        BranchRole.EDITOR,
      ]);
      await this.branchesService.checkActive(dto.branch_id);
    }

    this.checkStatus(
      expense,
      ExpenseStatus.DRAFT,
      'Only expenses that still need approval can be edited. Void and recreate instead.',
    );
    this.checkDetails({
      category: dto.category ?? expense.category,
      description:
        dto.description === undefined ? expense.description : dto.description,
      expense_date: dto.expense_date,
    });

    return this.saveChanges(
      expense,
      { ...dto, updated_at: new Date() },
      'UPDATE',
      currentUser,
    );
  }

  // --- Workflow Logic ---

  async approveLocal(
    id: string,
    currentUser: User,
  ): Promise<ExpenseResponseDto> {
    const expense = await this.getExpenseOrThrow(id);
    this.permissionService.checkBranchAccess(currentUser, expense.branch_id, [
      BranchRole.ADMIN,
    ]);
    this.checkStatus(
      expense,
      ExpenseStatus.DRAFT,
      'This expense has already been handled',
    );
    if (expense.fund_source !== FundSource.LOCAL) {
      throw new BadRequestException(
        'Expenses paid by Head Office must be sent to Head Office',
      );
    }

    // The database checks the balance as it saves
    return this.saveChanges(
      expense,
      this.approval(currentUser),
      'APPROVE_LOCAL',
      currentUser,
    );
  }

  async requestHO(id: string, currentUser: User): Promise<ExpenseResponseDto> {
    const expense = await this.getExpenseOrThrow(id);
    this.permissionService.checkBranchAccess(currentUser, expense.branch_id, [
      BranchRole.ADMIN,
    ]);
    this.checkStatus(
      expense,
      ExpenseStatus.DRAFT,
      'This expense has already been handled',
    );
    if (expense.fund_source !== FundSource.HO) {
      throw new BadRequestException(
        'Only expenses paid by Head Office can be sent to Head Office',
      );
    }

    return this.saveChanges(
      expense,
      { status: ExpenseStatus.PENDING },
      'REQUEST_HO',
      currentUser,
    );
  }

  async approveHO(id: string, currentUser: User): Promise<ExpenseResponseDto> {
    if (!this.permissionService.isGlobalAdmin(currentUser)) {
      throw new ForbiddenException(
        'Only HO admins can approve HO fund requests',
      );
    }

    const expense = await this.getExpenseOrThrow(id);
    this.checkStatus(
      expense,
      ExpenseStatus.PENDING,
      'This expense is not waiting for Head Office',
    );

    // The database checks the balance as it saves
    return this.saveChanges(
      expense,
      this.approval(currentUser),
      'APPROVE_HO',
      currentUser,
    );
  }

  async reject(
    id: string,
    dto: RejectExpenseDto,
    currentUser: User,
  ): Promise<ExpenseResponseDto> {
    if (!this.permissionService.isGlobalAdmin(currentUser)) {
      throw new ForbiddenException(
        'Only HO admins can reject HO fund requests',
      );
    }

    const expense = await this.getExpenseOrThrow(id);
    this.checkStatus(
      expense,
      ExpenseStatus.PENDING,
      'This expense is not waiting for Head Office',
    );

    return this.saveChanges(
      expense,
      {
        status: ExpenseStatus.REJECTED,
        rejected_by: currentUser.id,
        rejected_at: new Date(),
        rejection_reason: dto.reason,
      },
      'REJECT',
      currentUser,
    );
  }

  async void(
    id: string,
    dto: VoidExpenseDto,
    currentUser: User,
  ): Promise<ExpenseResponseDto> {
    const expense = await this.getExpenseOrThrow(id);

    // Head Office admins have every branch permission
    if (
      !this.permissionService.hasBranchPermission(
        currentUser,
        expense.branch_id,
        [BranchRole.ADMIN],
      )
    ) {
      throw new ForbiddenException('Only Admins can void expenses');
    }

    this.checkNotVoided(expense);
    if (expense.status === ExpenseStatus.REJECTED) {
      throw new BadRequestException('Rejected expenses cannot be voided');
    }

    return this.saveChanges(
      expense,
      {
        is_voided: true,
        void_reason: dto.reason,
        voided_by: currentUser.id,
        voided_at: new Date(),
      },
      'VOID',
      currentUser,
    );
  }
}
