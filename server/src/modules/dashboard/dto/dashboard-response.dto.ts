import { ApiProperty } from '@nestjs/swagger';

export class CurrencyTotalDto {
  @ApiProperty() currency!: string;
  @ApiProperty() count!: number;
  @ApiProperty({ description: 'In the currency itself' }) amount!: number;
  @ApiProperty({ description: 'PKR for one unit' }) rate!: number;
  @ApiProperty() pkr!: number;
}

export class BranchFundsDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() available!: number;
}

/** All amounts are in PKR unless noted */
export class DashboardResponseDto {
  @ApiProperty() available!: number;
  @ApiProperty() donations_total!: number;
  @ApiProperty() spent_total!: number;
  @ApiProperty() sent_to_ho!: number;
  @ApiProperty() donations_this_month!: number;
  @ApiProperty() donations_last_month!: number;
  @ApiProperty() spent_this_month!: number;
  @ApiProperty() spent_last_month!: number;
  @ApiProperty() pending_expenses_count!: number;
  @ApiProperty() pending_expenses_amount!: number;
  @ApiProperty() pending_transfers_count!: number;
  @ApiProperty() pending_transfers_amount!: number;
  @ApiProperty({ type: Number, nullable: true })
  head_office_available!: number | null;
  @ApiProperty({ type: [CurrencyTotalDto] }) by_currency!: CurrencyTotalDto[];
  @ApiProperty({ type: [BranchFundsDto] }) branches!: BranchFundsDto[];
}
