import { Module } from '@nestjs/common';
import { BranchesModule } from '../branches/branches.module.js';
import { DonorsController } from './donors.controller.js';
import { DonorsService } from './donors.service.js';

@Module({
  imports: [BranchesModule],
  controllers: [DonorsController],
  providers: [DonorsService],
})
export class DonorsModule {}
