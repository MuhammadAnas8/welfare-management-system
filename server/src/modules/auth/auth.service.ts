import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { SupabaseService } from '../../common/supabase/supabase.service.js';
import { LoginDto } from './dto/login.dto.js';
import { SignupDto } from './dto/signup.dto.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  AuthResponseDto,
} from './dto/auth-response.dto.js';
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

  private mapAuthResponse(
    profile: any,
    session: any,
    message?: string,
  ): AuthResponseDto {
    return {
      message,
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
      accessToken: session?.access_token,
      refreshToken: session?.refresh_token,
      expiresAt: session?.expires_at,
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

  async signup(payload: SignupDto): Promise<AuthResponseDto> {
    const { data, error } = await this.supabase.anon.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          name: payload.name,
        },
      },
    });

    if (error) {
      throw new BadRequestException(error.message);
    }

    const message = data.session
      ? 'Signup successful.'
      : 'Signup successful. Check your email for confirmation.';

    // Fetch full profile (created by trigger)
    const profile = await this.getFullProfile(data.user!.id);

    return this.mapAuthResponse(profile, data.session, message);
  }

  async login(payload: LoginDto): Promise<AuthResponseDto> {
    const { data, error } = await this.supabase.anon.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });

    if (error || !data.session) {
      throw new UnauthorizedException(error?.message ?? 'Invalid credentials');
    }

    const profile = await this.getFullProfile(data.user.id);

    if (profile.is_active === false) {
      throw new UnauthorizedException('This account has been deactivated');
    }

    return this.mapAuthResponse(profile, data.session);
  }

  getMe(user: any): MeResponseDto {
    return this.mapMe(user);
  }
}
