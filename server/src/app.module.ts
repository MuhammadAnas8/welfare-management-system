import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { REQUEST_LIMITS } from './common/config/request-limits.js';
import { ConfigModule } from '@nestjs/config';
import { AppLogger } from './common/logger/app-logger.service.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { SupabaseModule } from './common/supabase/supabase.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { BranchesModule } from './modules/branches/branches.module.js';
import { PermissionModule } from './common/permissions/permission.module.js';
import { DonationsModule } from './modules/donations/donations.module.js';
import { ExpensesModule } from './modules/expenses/expenses.module.js';
import { TransfersModule } from './modules/transfers/transfers.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { DonorsModule } from './modules/donors/donors.module.js';
import { InvitesModule } from './modules/invites/invites.module.js';
import { FundsModule } from './modules/funds/funds.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module.js';
@Module({
  imports: [
    AuthModule,
    SupabaseModule,
    UsersModule,
    InvitesModule,
    BranchesModule,
    PermissionModule,
    DonationsModule,
    DonorsModule,
    ExpensesModule,
    TransfersModule,
    DashboardModule,
    FundsModule,
    ReportsModule,
    AuditLogsModule,
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot({ throttlers: REQUEST_LIMITS }),
  ],
  controllers: [AppController],
  providers: [AppLogger, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
