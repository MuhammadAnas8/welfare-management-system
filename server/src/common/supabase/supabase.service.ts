import { Injectable, InternalServerErrorException, Logger, NotFoundException, BadRequestException, ConflictException } from "@nestjs/common";
import { getSupabaseAnonClient, getSupabaseServiceRoleClient } from "../lib/supabase.js";
import { PaginationDto } from "../dto/pagination.dto.js";

const UNIQUE_VIOLATION = '23505';

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);

  get anon() {
    return getSupabaseAnonClient();
  }

  get service() {
    return getSupabaseServiceRoleClient();
  }

  /**
   * Rules enforced in the database (balances, currencies, edit locks) raise
   * P0001 with a message written for the user.
   */
  private throwIfRuleBroken(error: { code?: string; message: string }) {
    if (error.code === 'P0001') throw new BadRequestException(error.message);
  }

  async query<T>(query: any): Promise<T> {
    const { data, error } = await query;

    if (error) {
      this.throwIfRuleBroken(error);
      this.logger.error(`Supabase error: ${error.message}`, error);
      throw new InternalServerErrorException('Database operation failed');
    }

    return data;
  }

  /**
   * Fetch a single record or throw NotFoundException.
   * Handles both "not found" (PGRST116) and "invalid UUID format" (22P02).
   */
  async single<T>(query: any, customMessage?: string): Promise<T> {
    const { data, error } = await query;

    if (error) {
      // PGRST116: No rows found
      // 22P02: Invalid input syntax for type uuid
      if (error.code === 'PGRST116' || error.code === '22P02') {
        throw new NotFoundException(customMessage || 'Record not found');
      }
      this.throwIfRuleBroken(error);

      this.logger.error(`Supabase error [${error.code}]: ${error.message}`, error);
      throw new InternalServerErrorException('Database operation failed');
    }

    return data as T;
  }

  /**
   * Forms send their own id for a new record. When the answer to a save is lost,
   * saving again finds the first record here instead of adding a second one.
   * Call it when an insert fails. null means it failed for another reason.
   */
  async findSaved<T>(
    table: string,
    error: { code?: string } | null,
    values: { id?: string } & Record<string, unknown>,
    select = '*',
  ): Promise<T | null> {
    if (error?.code !== UNIQUE_VIOLATION || !values.id) return null;

    const saved = await this.query<Record<string, unknown> | null>(
      this.service.from(table).select(select).eq('id', values.id).maybeSingle(),
    );
    if (!saved) return null;

    const isSame = Object.entries(values).every(
      ([key, value]) => value === undefined || saved[key] === value,
    );
    if (!isSame) {
      throw new ConflictException(
        'This was already saved. Close the form and correct it from the list.',
      );
    }
    return saved as T;
  }

  /**
   * Reusable pagination helper
   */
  async paginate<T>(
    queryBuilder: any,
    options: PaginationDto,
  ): Promise<{ data: T[]; success: boolean; timestamp: string; meta: { total: number; page: number; limit: number; lastPage: number } }> {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await queryBuilder.range(from, to);

    if (error) {
      this.logger.error(`Supabase Pagination Error: ${error.message}`, error);
      throw new InternalServerErrorException('Database operation failed');
    }

    const total = count || 0;
    const lastPage = Math.ceil(total / limit);

    return {
      success: true,
      data: data as T[],
      meta: {
        total,
        page,
        limit,
        lastPage,
      },
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Reusable voiding logic
   */
  async voidRecord<T>(
    table: string,
    id: string,
    reason: string,
    voidedBy: string,
  ): Promise<{ data: T; oldData: T }> {
    const oldData = await this.single<any>(
      this.service.from(table).select('*').eq('id', id).single(),
      `Record in ${table} with ID ${id} not found`
    );

    if (oldData.is_voided) {
      throw new BadRequestException(`Record in ${table} is already voided`);
    }

    const { data, error } = await this.service
      .from(table)
      .update({
        is_voided: true,
        void_reason: reason,
        voided_by: voidedBy,
        voided_at: new Date(),
        updated_at: new Date(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      this.throwIfRuleBroken(error);
      this.logger.error(`Supabase Void Error: ${error.message}`, error);
      throw new InternalServerErrorException(`Failed to void record in ${table}`);
    }

    return { data: data as T, oldData: oldData as T };
  }
}
