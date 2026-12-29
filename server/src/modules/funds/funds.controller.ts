import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.gurad.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { CurrencyCode } from '../donations/enums/currency.enum.js';
import { GlobalRole } from '../users/enums/roles.enum.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  FundsSetupDto,
  ReferenceRateDto,
  SetOpeningBalanceDto,
  SetReferenceRateDto,
} from './dto/funds.dto.js';
import { FundsService } from './funds.service.js';

@ApiTags('Funds')
@ApiBearerAuth()
@Controller('funds')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles({ global: [GlobalRole.SUPER_ADMIN, GlobalRole.ADMIN] })
export class FundsController {
  constructor(private readonly fundsService: FundsService) {}

  @ApiOperation({ summary: 'Get opening balances and reference rates' })
  @ApiOkResponse({ type: FundsSetupDto })
  @Get()
  getSetup(): Promise<FundsSetupDto> {
    return this.fundsService.getSetup();
  }

  @ApiOperation({ summary: 'Set what a branch had before its first record' })
  @ApiOkResponse({ type: FundsSetupDto })
  @Put('opening-balance')
  setOpeningBalance(
    @Body() dto: SetOpeningBalanceDto,
    @CurrentUser() user: User,
  ): Promise<FundsSetupDto> {
    return this.fundsService.setOpeningBalance(dto, user);
  }

  @ApiOperation({
    summary: 'Set the PKR rate used until a real transfer has one',
  })
  @ApiOkResponse({ type: [ReferenceRateDto] })
  @Put('rates/:currency')
  setReferenceRate(
    @Param('currency', new ParseEnumPipe(CurrencyCode)) currency: CurrencyCode,
    @Body() { rate }: SetReferenceRateDto,
    @CurrentUser() user: User,
  ): Promise<ReferenceRateDto[]> {
    return this.fundsService.setReferenceRate(currency, rate, user);
  }
}
