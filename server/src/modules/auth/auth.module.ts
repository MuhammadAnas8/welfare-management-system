import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PermissionModule } from '../../common/permissions/permission.module.js';
import { SupabaseModule } from '../../common/supabase/supabase.module.js';

@Module({
  imports: [PermissionModule, SupabaseModule],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
