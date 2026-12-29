import { Module } from '@nestjs/common';
import { BranchesModule } from '../branches/branches.module.js';
import { FundsController } from './funds.controller.js';
import { FundsService } from './funds.service.js';

@Module({
  imports: [BranchesModule],
  controllers: [FundsController],
  providers: [FundsService],
})
export class FundsModule {}
