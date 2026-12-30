import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshDto } from './dto/refresh.dto.js';
import { LimitAttempts } from '../../common/config/request-limits.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.gurad.js';
import { ApiBearerAuth, ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { MeResponseDto } from './dto/me.response.dto.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @ApiOperation({
    operationId: 'login',
    summary: 'User login',
    description: 'Returns access token',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @LimitAttempts()
  @Post('login')
  @HttpCode(200)
  login(@Body() payload: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(payload);
  }

  @ApiOperation({
    operationId: 'refresh',
    summary: 'Renew the session',
    description: 'The old refresh token stops working',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @Post('refresh')
  @HttpCode(200)
  refresh(@Body() { refresh_token }: RefreshDto): Promise<AuthResponseDto> {
    return this.authService.refresh(refresh_token);
  }

  @ApiBearerAuth()
  @ApiOperation({
    operationId: 'getMe',
    summary: 'Get current user information',
    description: 'get current user information',
  })
  @ApiOkResponse({ type: MeResponseDto })
  @Get('me')
  @UseGuards(JwtAuthGuard)
  getMe(@Req() req: any): MeResponseDto {
    return this.authService.getMe(req.user);
  }
}
