import {
  Injectable,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { AuditService } from '../../common/audit/audit.service.js';
import { PermissionService } from '../../common/permissions/permission.service.js';
import { User } from '../users/interfaces/user.interface.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { UpdateExpenseDto } from './dto/update-expense.dto.js';
import { RejectExpenseDto } from './dto/reject-expense.dto.js';
import { VoidExpenseDto } from './dto/void-expense.dto.js';
import { ExpenseStatus, FundSource } from './enums/expense.enum.js';
import { Expense } from './interfaces/expense.interface.js';
import { BranchRole, GlobalRole } from '../users/enums/roles.enum.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { ExpenseResponseDto } from './dto/expense-response.dto.js';

@Injectable()
export class ExpensesService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly auditService: AuditService,
    private readonly permissionService: PermissionService,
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

  private async generateExpenseNumber(): Promise<string> {
    const prefix = 'EXP';
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const { count } = await this.supabase.service
      .from('expenses')
      .select('*', { count: 'exact', head: true });
    
    const sequence = (count || 0) + 1;
    return `${prefix}-${datePart}-${sequence.toString().padStart(4, '0')}`;
  }

  // --- Core CRUD ---

  async create(dto: CreateExpenseDto, currentUser: User): Promise<ExpenseResponseDto> {
    this.permissionService.checkBranchAccess(currentUser, dto.branch_id, [
      BranchRole.ADMIN,
      BranchRole.EDITOR,
    ]);

    const expense_number = await this.generateExpenseNumber();

    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('expenses')
        .insert({
          ...dto,
          expense_number,
          status: ExpenseStatus.DRAFT,
          created_by: currentUser.id,
        })
        .select(`
          *,
          branch:branches (name),
          creator:users!expenses_created_by_fkey (full_name)
        `)
        .single(),
    );

    await this.auditService.log(currentUser, 'CREATE', 'expenses', data.id, dto);
    return this.mapExpense(data);
  }

  async findAll(currentUser: User, pagination: PaginationDto, branchId?: string) {
    let query = this.supabase.service.from('expenses').select(
      `
        *,
        branch:branches (name),
        creator:users!expenses_created_by_fkey (full_name),
        approver:users!expenses_approved_by_fkey (full_name)
      `,
      { count: 'exact' },
    );

    query = this.permissionService.applyVisibilityFilter(query, currentUser, branchId);

    const result = await this.supabase.paginate<any>(
      query.order('created_at', { ascending: false }),
      pagination,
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
        .select(`
          *,
          branch:branches (name),
          creator:users!expenses_created_by_fkey (full_name),
          approver:users!expenses_approved_by_fkey (full_name)
        `)
        .eq('id', id)
        .single(),
      `Expense with ID ${id} not found`,
    );

    this.permissionService.checkBranchAccess(currentUser, data.branch_id);
    return this.mapExpense(data);
  }

  async update(id: string, dto: UpdateExpenseDto, currentUser: User): Promise<ExpenseResponseDto> {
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
    }

    if (expense.status !== ExpenseStatus.DRAFT) {
      throw new BadRequestException('Approved/Rejected expenses are locked. Void and recreate instead.');
    }

    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('expenses')
        .update({
          ...dto,
          updated_at: new Date(),
        })
        .eq('id', id)
        .select(`
          *,
          branch:branches (name),
          creator:users!expenses_created_by_fkey (full_name)
        `)
        .single(),
    );

    await this.auditService.log(currentUser, 'UPDATE', 'expenses', id, dto, expense);
    return this.mapExpense(data);
  }

  // --- Workflow Logic ---

  async approveLocal(id: string, currentUser: User): Promise<ExpenseResponseDto> {
    const expense = await this.getExpenseOrThrow(id);
    this.permissionService.checkBranchAccess(currentUser, expense.branch_id, [BranchRole.ADMIN]);

    if (expense.status !== ExpenseStatus.DRAFT) {
      throw new BadRequestException('Can only approve draft expenses locally');
    }

    if (expense.fund_source !== FundSource.LOCAL) {
      throw new BadRequestException('Only local fund sources can be approved by branch admin');
    }

    // The database checks the balance as it saves
    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('expenses')
        .update({
          status: ExpenseStatus.APPROVED,
          approved_by: currentUser.id,
          approved_at: new Date(),
        })
        .eq('id', id)
        .select(`
          *,
          branch:branches (name),
          creator:users!expenses_created_by_fkey (full_name),
          approver:users!expenses_approved_by_fkey (full_name)
        `)
        .single(),
    );

    await this.auditService.log(currentUser, 'APPROVE_LOCAL', 'expenses', id, null, expense);
    return this.mapExpense(data);
  }

  async requestHO(id: string, currentUser: User): Promise<ExpenseResponseDto> {
    const expense = await this.getExpenseOrThrow(id);
    this.permissionService.checkBranchAccess(currentUser, expense.branch_id, [BranchRole.ADMIN]);

    if (expense.status !== ExpenseStatus.DRAFT) {
      throw new BadRequestException('Can only request HO funds for draft expenses');
    }

    if (expense.fund_source !== FundSource.HO) {
      throw new BadRequestException('Fund source must be set to HO to request HO funds');
    }

    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('expenses')
        .update({
          status: ExpenseStatus.PENDING,
          updated_at: new Date(),
        })
        .eq('id', id)
        .select(`
          *,
          branch:branches (name),
          creator:users!expenses_created_by_fkey (full_name)
        `)
        .single(),
    );

    await this.auditService.log(currentUser, 'REQUEST_HO', 'expenses', id, null, expense);
    return this.mapExpense(data);
  }

  async approveHO(id: string, currentUser: User): Promise<ExpenseResponseDto> {
    if (!this.permissionService.isGlobalAdmin(currentUser)) {
      throw new ForbiddenException('Only HO admins can approve HO fund requests');
    }

    const expense = await this.getExpenseOrThrow(id);

    if (expense.status !== ExpenseStatus.PENDING) {
      throw new BadRequestException('Can only approve expenses in pending status');
    }

    // The database checks the balance as it saves
    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('expenses')
        .update({
          status: ExpenseStatus.APPROVED,
          approved_by: currentUser.id,
          approved_at: new Date(),
        })
        .eq('id', id)
        .select(`
          *,
          branch:branches (name),
          creator:users!expenses_created_by_fkey (full_name),
          approver:users!expenses_approved_by_fkey (full_name)
        `)
        .single(),
    );

    await this.auditService.log(currentUser, 'APPROVE_HO', 'expenses', id, null, expense);
    return this.mapExpense(data);
  }

  async reject(id: string, dto: RejectExpenseDto, currentUser: User): Promise<ExpenseResponseDto> {
    if (!this.permissionService.isGlobalAdmin(currentUser)) {
      throw new ForbiddenException('Only HO admins can reject HO fund requests');
    }

    const expense = await this.getExpenseOrThrow(id);

    if (expense.status !== ExpenseStatus.PENDING) {
      throw new BadRequestException('Can only reject expenses in pending status');
    }

    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('expenses')
        .update({
          status: ExpenseStatus.REJECTED,
          rejected_by: currentUser.id,
          rejected_at: new Date(),
          rejection_reason: dto.reason,
        })
        .eq('id', id)
        .select(`
          *,
          branch:branches (name),
          creator:users!expenses_created_by_fkey (full_name)
        `)
        .single(),
    );

    await this.auditService.log(currentUser, 'REJECT', 'expenses', id, dto, expense);
    return this.mapExpense(data);
  }

  async void(id: string, dto: VoidExpenseDto, currentUser: User): Promise<ExpenseResponseDto> {
    const expense = await this.getExpenseOrThrow(id);
    
    const isHOAdmin = this.permissionService.isGlobalAdmin(currentUser);
    const isBranchAdmin = this.permissionService.hasBranchPermission(currentUser, expense.branch_id, [BranchRole.ADMIN]);

    if (!isHOAdmin && !isBranchAdmin) {
      throw new ForbiddenException('Only Admins can void expenses');
    }

    const data = await this.supabase.single<any>(
      this.supabase.service
        .from('expenses')
        .update({
          is_voided: true,
          void_reason: dto.reason,
          voided_by: currentUser.id,
          voided_at: new Date(),
        })
        .eq('id', id)
        .select(`
          *,
          branch:branches (name),
          creator:users!expenses_created_by_fkey (full_name),
          approver:users!expenses_approved_by_fkey (full_name)
        `)
        .single(),
    );

    await this.auditService.log(currentUser, 'VOID', 'expenses', id, dto, expense);
    return this.mapExpense(data);
  }
}
