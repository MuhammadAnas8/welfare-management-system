import { Module } from '@nestjs/common';
import { BranchesModule } from '../branches/branches.module.js';
import { TransfersController } from './transfers.controller.js';
import { TransfersService } from './transfers.service.js';

@Module({
  imports: [BranchesModule],
  controllers: [TransfersController],
  providers: [TransfersService],
})
export class TransfersModule {}
