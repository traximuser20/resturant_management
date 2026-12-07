import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ReservationsService } from './reservations.service.js';
import {
  CreateReservationDto,
  CreateWaitlistDto,
  UpdateReservationDto,
  UpdateWaitlistDto,
} from './dto/reservation.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@ApiTags('reservations')
@ApiBearerAuth()
@Controller('reservations')
@UseGuards(JwtAuthGuard)
export class ReservationsController {
  constructor(private svc: ReservationsService) {}

  @Get()
  list(@Request() req: any) {
    return this.svc.list(req.user.restaurantId);
  }

  @Get('availability')
  @ApiOperation({ summary: 'Hourly availability slots for a day (defaults to today, UTC)' })
  availability(
    @Request() req: any,
    @Query('date') date?: string,
    @Query('partySize') partySize?: string,
  ) {
    const day = date || new Date().toISOString().slice(0, 10);
    return this.svc.availability(req.user.restaurantId, day, partySize ? +partySize : undefined);
  }

  @Post()
  create(@Request() req: any, @Body() body: CreateReservationDto) {
    return this.svc.create(req.user.restaurantId, body);
  }

  @Patch(':id')
  update(@Request() req: any, @Param('id') id: string, @Body() body: UpdateReservationDto) {
    return this.svc.update(req.user.restaurantId, id, body);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  remove(@Request() req: any, @Param('id') id: string) {
    return this.svc.remove(req.user.restaurantId, id);
  }

  @Get('waitlist')
  waitlist(@Request() req: any) {
    return this.svc.listWaitlist(req.user.restaurantId);
  }

  @Post('waitlist')
  addWaitlist(@Request() req: any, @Body() body: CreateWaitlistDto) {
    return this.svc.addWaitlist(req.user.restaurantId, body);
  }

  @Patch('waitlist/:id')
  updateWaitlist(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: UpdateWaitlistDto,
  ) {
    return this.svc.updateWaitlist(req.user.restaurantId, id, body.status);
  }
}
