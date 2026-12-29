import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReportPeriodDto {
  @ApiProperty({ example: '2026-10-01' }) from!: string;
  @ApiProperty({
    example: '2027-01-01',
    description: 'The first day after the period',
  })
  to!: string;
  @ApiProperty() is_complete!: boolean;
}

/** opening + donated + received - spent - sent = closing */
export class ReportTotalsDto {
  @ApiProperty() currency!: string;
  @ApiProperty() opening!: number;
  @ApiProperty() donated!: number;
  @ApiProperty({ description: 'Transfers in' }) received!: number;
  @ApiProperty() spent!: number;
  @ApiProperty({ description: 'Transfers out, including those on the way' })
  sent!: number;
  @ApiProperty() closing!: number;
  @ApiProperty({ description: 'Sent but not received when the period ended' })
  on_the_way!: number;
  @ApiProperty({ description: 'In the period before' })
  previous_donated!: number;
  @ApiProperty({ description: 'In the period before' })
  previous_spent!: number;
}

export class ReportCurrencyDto extends ReportTotalsDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'PKR for one unit in the last transfer before the period ended. For estimates only.',
  })
  rate!: number | null;
  @ApiProperty({ description: 'No transfer yet, so the rate was set by hand' })
  is_reference_rate!: boolean;
}

export class ReportBranchDto extends ReportTotalsDto {
  @ApiProperty() id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() is_active!: boolean;
}

export class ReportCategoryDto {
  @ApiProperty() category!: string;
  @ApiProperty({ enum: ['local', 'ho'] }) fund_source!: string;
  @ApiProperty() currency!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() count!: number;
}

export class ReportMonthDto {
  @ApiProperty({ example: '2026-10-01' }) month!: string;
  @ApiProperty() currency!: string;
  @ApiProperty() donated!: number;
  @ApiProperty() spent!: number;
}

/** What the get_report database function returns */
export class ReportFiguresDto {
  @ApiProperty({
    type: ReportTotalsDto,
    nullable: true,
    description: 'Only when the whole organisation is covered',
  })
  head_office!: ReportTotalsDto | null;
  @ApiProperty({ type: [ReportCurrencyDto] }) currencies!: ReportCurrencyDto[];
  @ApiProperty({ type: [ReportBranchDto] }) branches!: ReportBranchDto[];
  @ApiProperty({ type: [ReportCategoryDto] }) categories!: ReportCategoryDto[];
  @ApiProperty({ type: [ReportMonthDto] }) months!: ReportMonthDto[];
}

export class ReportResponseDto extends ReportFiguresDto {
  @ApiProperty({ type: ReportPeriodDto }) period!: ReportPeriodDto;
}

export class ReportDonationDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: '2026-10-05' }) date!: string;
  @ApiPropertyOptional({ description: 'Only when asked for' })
  donor_name?: string;
  @ApiProperty() branch_name!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() currency!: string;
}

export class ReportExpenseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ example: '2026-10-05' }) date!: string;
  @ApiProperty() title!: string;
  @ApiProperty() category!: string;
  @ApiProperty({ enum: ['local', 'ho'] }) fund_source!: string;
  @ApiProperty() branch_name!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() currency!: string;
}

export class ReportRecordsResponseDto {
  @ApiProperty() total!: number;
  @ApiProperty() limit!: number;
  @ApiProperty({ description: 'More than the limit, so no rows are returned' })
  is_too_long!: boolean;
  @ApiProperty({ type: [ReportDonationDto] }) donations!: ReportDonationDto[];
  @ApiProperty({ type: [ReportExpenseDto] }) expenses!: ReportExpenseDto[];
}
