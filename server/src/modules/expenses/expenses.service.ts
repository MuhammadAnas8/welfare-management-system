import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { checkRecordDate } from '../../common/lib/record-date.js';
import { searchIn } from '../../common/lib/search.js';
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
import { ExpenseFilterDto, VOIDED } from './dto/expense-filter.dto.js';
import { ExpenseResponseDto } from './dto/expense-response.dto.js';

const WITH_NAMES = `
  *,
  branch:branches (name),
  creator:users!expenses_created_by_fkey (full_name),
  approver:users!expenses_approved_by_fkey (full_name),
  voider:users!expenses_voided_by_fkey (full_name)
`;

const UNIQUE_VIOLATION = '23505';
const MAX_NUMBER_ATTEMPTS = 5;

/** For correcting an approved expense. The database has the same rule. */
const EDIT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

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
      voided_by_name: e.voider?.full_name,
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
   * `isRepeat`: the form was sent twice, and this is what the first one saved.
   */
  private async insertWithNumber(
    form: CreateExpenseDto & { created_by: string },
    progress: object,
  ): Promise<{ data: any; isRepeat: boolean }> {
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
          ...form,
          ...progress,
          expense_number: `EXP-${datePart}-${sequence.toString().padStart(4, '0')}`,
        })
        .select(WITH_NAMES)
        .single();

      const saved = await this.supabase.findSaved(
        'expenses',
        result.error,
        { ...form },
        WITH_NAMES,
      );
      if (saved) return { data: saved, isRepeat: true };

      if (
        result.error?.code !== UNIQUE_VIOLATION ||
        attempt === MAX_NUMBER_ATTEMPTS
      ) {
        return {
          data: await this.supabase.single<any>(result),
          isRepeat: false,
        };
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

  /** Anyone who records can edit a draft. After approval, only who can approve it. */
  private checkCanEdit(expense: Expense, currentUser: User) {
    this.checkNotVoided(expense);
    if (expense.status === ExpenseStatus.DRAFT) return;

    if (expense.status !== ExpenseStatus.APPROVED) {
      throw new BadRequestException(
        'Only expenses that need approval or were approved can be edited',
      );
    }
    this.permissionService.checkHolderAccess(
      currentUser,
      expense.fund_source === FundSource.LOCAL ? expense.branch_id : null,
      [BranchRole.ADMIN],
    );
    const approvedAt = new Date(expense.approved_at ?? expense.created_at);
    if (Date.now() > approvedAt.getTime() + EDIT_WINDOW_MS) {
      throw new BadRequestException(
        'This expense was approved more than 7 days ago. Void it and record it again.',
      );
    }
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
    checkRecordDate(details.expense_date);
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
    const { data, isRepeat } = await this.insertWithNumber(
      { ...dto, created_by: currentUser.id },
      progress,
    );
    if (isRepeat) return this.mapExpense(data);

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
      .eq('is_voided', filter.status === VOIDED);

    if (filter.status && filter.status !== VOIDED) {
      query = query.eq('status', filter.status);
    }
    if (filter.category) query = query.eq('category', filter.category);
    if (filter.from) query = query.gte('expense_date', filter.from);
    if (filter.to) query = query.lte('expense_date', filter.to);

    const search = searchIn(
      ['title', 'description', 'expense_number'],
      filter.search,
    );
    if (search) query = query.or(search);

    query = this.permissionService.applyVisibilityFilter(
      query,
      currentUser,
      filter.branch_id,
    );

    const result = await this.supabase.paginate<any>(
      query
        .order('expense_date', { ascending: false })
        .order('created_at', { ascending: false }),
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

    this.checkCanEdit(expense, currentUser);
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
