import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { BranchFilterDto } from '../../common/dto/branch-filter.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.gurad.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  AssignTransferDto,
  ReceiveTransferDto,
  RejectTransferDto,
  RequestTransferDto,
  SendTransferDto,
} from './dto/transfer.dto.js';
import { TransfersService } from './transfers.service.js';

/** Who may do what depends on both branches, so the service checks it */
@ApiTags('Transfers')
@ApiBearerAuth()
@Controller('transfers')
@UseGuards(JwtAuthGuard)
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @ApiOperation({ summary: 'List transfers and requests for funds' })
  @Get()
  findAll(@Query() query: BranchFilterDto, @CurrentUser() user: User) {
    return this.transfersService.findAll(user, query, query.branch_id);
  }

  @ApiOperation({ summary: 'Send money' })
  @Post()
  send(@Body() dto: SendTransferDto, @CurrentUser() user: User) {
    return this.transfersService.send(dto, user);
  }

  @ApiOperation({ summary: 'Ask Head Office for funds (Branch Admin)' })
  @Post('requests')
  request(@Body() dto: RequestTransferDto, @CurrentUser() user: User) {
    return this.transfersService.request(dto, user);
  }

  @ApiOperation({ summary: 'Pick who sends the requested funds (HO Admin)' })
  @Post(':id/assign')
  assign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignTransferDto,
    @CurrentUser() user: User,
  ) {
    return this.transfersService.assign(id, dto, user);
  }

  @ApiOperation({ summary: 'Confirm the amount that arrived' })
  @Post(':id/receive')
  receive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReceiveTransferDto,
    @CurrentUser() user: User,
  ) {
    return this.transfersService.receive(id, dto, user);
  }

  @ApiOperation({ summary: 'Reject a request, or a transfer that never arrived' })
  @Post(':id/reject')
  reject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectTransferDto,
    @CurrentUser() user: User,
  ) {
    return this.transfersService.reject(id, dto, user);
  }
}
