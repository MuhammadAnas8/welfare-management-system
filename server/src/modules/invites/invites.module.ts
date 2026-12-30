import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { BranchesModule } from '../branches/branches.module.js';
import { UsersModule } from '../users/users.module.js';
import { InvitesController } from './invites.controller.js';
import { InvitesService } from './invites.service.js';

@Module({
  imports: [AuthModule, BranchesModule, UsersModule],
  controllers: [InvitesController],
  providers: [InvitesService],
})
export class InvitesModule {}
