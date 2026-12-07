import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { KdsService } from './kds.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('kds')
@ApiBearerAuth()
@Controller('kds')
@UseGuards(JwtAuthGuard)
export class KdsController {
  constructor(private svc: KdsService) {}

  @Get('stations')
  stations(@Request() req: any) {
    return this.svc.listStations(req.user.restaurantId);
  }

  @Post('stations')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createStation(@Request() req: any, @Body() body: any) {
    return this.svc.createStation(req.user.restaurantId, body);
  }

  @Get('tickets')
  tickets(
    @Request() req: any,
    @Query('stationId') stationId?: string,
    @Query('status') status?: string,
  ) {
    return this.svc.listTickets(req.user.restaurantId, stationId, status);
  }

  @Post('tickets')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER', 'CHEF')
  createTicket(@Request() req: any, @Body() body: any) {
    return this.svc.createTicket(req.user.restaurantId, body);
  }

  @Patch('tickets/:id/status')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER', 'CHEF')
  status(
    @Request() req: any,
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.svc.updateStatus(req.user.restaurantId, id, status);
  }
}
