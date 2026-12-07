import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ReservationsService } from './reservations.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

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

  @Post()
  create(@Request() req: any, @Body() body: any) {
    return this.svc.create(req.user.restaurantId, body);
  }

  @Patch(':id')
  update(@Request() req: any, @Param('id') id: string, @Body() body: any) {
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
  addWaitlist(@Request() req: any, @Body() body: any) {
    return this.svc.addWaitlist(req.user.restaurantId, body);
  }
}
