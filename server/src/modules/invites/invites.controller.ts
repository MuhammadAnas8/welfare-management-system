import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { LimitAttempts } from '../../common/config/request-limits.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.gurad.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AuthResponseDto } from '../auth/dto/auth-response.dto.js';
import { BranchRole, GlobalRole } from '../users/enums/roles.enum.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  AcceptInviteDto,
  CheckInviteDto,
  CreateInviteDto,
  InviteDetailsDto,
  InviteLinkDto,
} from './dto/invite.dto.js';
import { InvitesService } from './invites.service.js';

const ADMINS = {
  global: [GlobalRole.SUPER_ADMIN, GlobalRole.ADMIN],
  branch: [BranchRole.ADMIN],
};

@ApiTags('Invites')
@Controller('invites')
export class InvitesController {
  constructor(private readonly invitesService: InvitesService) {}

  @ApiBearerAuth()
  @ApiOperation({ summary: 'Add a person and get the link to send them' })
  @ApiCreatedResponse({ type: InviteLinkDto })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ADMINS)
  @Post()
  create(
    @Body() dto: CreateInviteDto,
    @CurrentUser() user: User,
  ): Promise<InviteLinkDto> {
    return this.invitesService.create(dto, user);
  }

  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get a new link for someone who has not joined yet',
  })
  @ApiCreatedResponse({ type: InviteLinkDto })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(ADMINS)
  @Post('users/:userId/link')
  renewLink(
    @Param('userId', ParseUUIDPipe) userId: string,
    @CurrentUser() user: User,
  ): Promise<InviteLinkDto> {
    return this.invitesService.renewLink(userId, user);
  }

  // POST, so that links don't end up in the logs of servers on the way
  @ApiOperation({ summary: 'See who a link is for' })
  @ApiOkResponse({ type: InviteDetailsDto })
  @LimitAttempts()
  @Post('check')
  @HttpCode(200)
  check(@Body() { token }: CheckInviteDto): Promise<InviteDetailsDto> {
    return this.invitesService.check(token);
  }

  @ApiOperation({ summary: 'Choose a password and sign in' })
  @ApiOkResponse({ type: AuthResponseDto })
  @LimitAttempts()
  @Post('accept')
  @HttpCode(200)
  accept(@Body() dto: AcceptInviteDto): Promise<AuthResponseDto> {
    return this.invitesService.accept(dto);
  }
}
