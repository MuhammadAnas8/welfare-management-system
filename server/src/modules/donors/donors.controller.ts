import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.gurad.js';
import { User } from '../users/interfaces/user.interface.js';
import {
  CreateDonorDto,
  DonorDetailsDto,
  DonorFilterDto,
  DonorResponseDto,
  UpdateDonorDto,
} from './dto/donor.dto.js';
import { DonorsService } from './donors.service.js';

/** The service checks the donor's branch, which only it knows */
@ApiTags('Donors')
@ApiBearerAuth()
@Controller('donors')
@UseGuards(JwtAuthGuard)
export class DonorsController {
  constructor(private readonly donorsService: DonorsService) {}

  @ApiOperation({
    summary: 'Search and list donors, with their last paid month',
  })
  @ApiOkResponse({ type: [DonorResponseDto] })
  @Get()
  findAll(@Query() filter: DonorFilterDto, @CurrentUser() user: User) {
    return this.donorsService.findAll(filter, user);
  }

  @ApiOperation({ summary: 'Get a donor with everything they gave' })
  @ApiOkResponse({ type: DonorDetailsDto })
  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<DonorDetailsDto> {
    return this.donorsService.findOne(id, user);
  }

  @ApiOperation({ summary: 'Add a donor who has not donated yet' })
  @ApiCreatedResponse({ type: DonorResponseDto })
  @Post()
  create(
    @Body() dto: CreateDonorDto,
    @CurrentUser() user: User,
  ): Promise<DonorResponseDto> {
    return this.donorsService.create(dto, user);
  }

  @ApiOperation({ summary: 'Correct a donor, or move them to another branch' })
  @ApiOkResponse({ type: DonorResponseDto })
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDonorDto,
    @CurrentUser() user: User,
  ): Promise<DonorResponseDto> {
    return this.donorsService.update(id, dto, user);
  }
}
