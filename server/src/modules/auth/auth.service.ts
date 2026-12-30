import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { LoginDto } from './dto/login.dto.js';
import { User } from '../users/interfaces/user.interface.js';
import type { Session } from '@supabase/supabase-js';
import { createSupabaseSessionClient } from '../../common/lib/supabase.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { MeResponseDto } from './dto/me.response.dto.js';
import { PermissionService } from '../../common/permissions/permission.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly supabase: SupabaseService,
    private readonly permissionService: PermissionService,
  ) {}

  private async getFullProfile(userId: string) {
    return this.supabase.single<User>(
      this.supabase.service
        .from('users')
        .select('*, user_branch_roles!user_branch_roles_user_id_fkey(*)')
        .eq('id', userId)
        .single(),
    );
  }

  private mapAuthResponse(profile: any, session: Session): AuthResponseDto {
    return {
      id: profile.id,
      email: profile.email,
      name: profile.full_name,
      global_role: profile.global_role,
      branches: (profile.user_branch_roles || []).map((ubr: any) => ({
        id: ubr.id,
        branch_id: ubr.branch_id,
        branch_role: ubr.branch_role,
        assigned_at: ubr.assigned_at,
      })),
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
      permissions: this.permissionService.getPermissions(profile),
    };
  }

  private mapMe(user: any): MeResponseDto {
    return {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      global_role: user.global_role,
      branches: (user.user_branch_roles || []).map((ubr: any) => ({
        id: ubr.id,
        branch_id: ubr.branch_id,
        branch_role: ubr.branch_role,
        assigned_at: ubr.assigned_at,
      })),
      permissions: this.permissionService.getPermissions(user),
    };
  }

  private async startSession(session: Session): Promise<AuthResponseDto> {
    const profile = await this.getFullProfile(session.user.id);

    if (profile.is_active === false) {
      throw new UnauthorizedException('This account has been deactivated');
    }
    return this.mapAuthResponse(profile, session);
  }

  async login({ email, password }: LoginDto): Promise<AuthResponseDto> {
    const { data, error } =
      await createSupabaseSessionClient().auth.signInWithPassword({
        email,
        password,
      });

    if (error || !data.session) {
      throw new UnauthorizedException(error?.message ?? 'Invalid credentials');
    }
    return this.startSession(data.session);
  }

  /** Access tokens last an hour. This gives a new one without a password. */
  async refresh(refreshToken: string): Promise<AuthResponseDto> {
    const { data, error } =
      await createSupabaseSessionClient().auth.refreshSession({
        refresh_token: refreshToken,
      });

    // Nobody should be signed out because Supabase was busy for a moment
    if (error && (!error.status || error.status >= 429)) {
      throw new ServiceUnavailableException('Please try again in a moment');
    }
    if (error || !data.session) {
      throw new UnauthorizedException('Your session has ended. Sign in again.');
    }
    return this.startSession(data.session);
  }

  getMe(user: any): MeResponseDto {
    return this.mapMe(user);
  }
}
