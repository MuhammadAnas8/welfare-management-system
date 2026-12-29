import { ApiProperty } from '@nestjs/swagger';

/** Real amounts, in this currency */
export class CurrencyFundsDto {
  @ApiProperty() currency!: string;
  @ApiProperty({ description: 'donated + received - spent - sent' })
  available!: number;
  @ApiProperty() donated!: number;
  @ApiProperty({ description: 'Transfers in' }) received!: number;
  @ApiProperty() spent!: number;
  @ApiProperty({ description: 'Transfers out, including those on the way' })
  sent!: number;
  @ApiProperty() on_the_way!: number;
  @ApiProperty() donated_this_month!: number;
  @ApiProperty() donated_last_month!: number;
  @ApiProperty() spent_this_month!: number;
  @ApiProperty() spent_last_month!: number;
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'PKR for one unit in the latest received transfer. For estimates only.',
  })
  rate!: number | null;
}

export class BranchFundsDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() currency!: string;
  @ApiProperty() available!: number;
}

/** In PKR */
export class HeadOfficeFundsDto {
  @ApiProperty() available!: number;
  @ApiProperty() on_the_way!: number;
  @ApiProperty() spent_this_month!: number;
  @ApiProperty() spent_last_month!: number;
}

export class DashboardResponseDto {
  @ApiProperty({
    type: HeadOfficeFundsDto,
    nullable: true,
    description: 'Only when the whole organisation is covered',
  })
  head_office!: HeadOfficeFundsDto | null;
  @ApiProperty({ type: [CurrencyFundsDto] }) currencies!: CurrencyFundsDto[];
  @ApiProperty({ type: [BranchFundsDto] }) branches!: BranchFundsDto[];
  @ApiProperty() expenses_to_approve!: number;
  @ApiProperty() transfers_to_confirm!: number;
  @ApiProperty() open_requests!: number;
}
