import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsUUID, Min } from 'class-validator';

export class SetOpeningBalanceDto {
  @ApiPropertyOptional({ description: 'Leave out for Head Office' })
  @IsOptional()
  @IsUUID()
  branch_id?: string;

  @ApiProperty({
    example: 50000,
    description: "In the branch's currency, or PKR for Head Office",
  })
  @IsNumber()
  @Min(0)
  amount!: number;
}

export class SetReferenceRateDto {
  @ApiProperty({ example: 76, description: 'PKR for one unit' })
  @IsNumber()
  @Min(0.0001)
  rate!: number;
}

export class OpeningBalanceDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'null is Head Office',
  })
  branch_id!: string | null;
  @ApiProperty() name!: string;
  @ApiProperty() currency!: string;
  @ApiProperty() amount!: number;
}

export class ReferenceRateDto {
  @ApiProperty() currency!: string;
  @ApiProperty() name!: string;
  @ApiProperty() rate!: number;
  @ApiProperty() updated_at!: string;
}

export class FundsSetupDto {
  @ApiProperty({ type: [OpeningBalanceDto] })
  opening_balances!: OpeningBalanceDto[];
  @ApiProperty({ type: [ReferenceRateDto] })
  reference_rates!: ReferenceRateDto[];
}
