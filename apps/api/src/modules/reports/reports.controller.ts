import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { ReportsService } from './reports.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'MANAGER')
export class ReportsController {
  constructor(private svc: ReportsService) {}

  @Get('sales-summary')
  salesSummary(
    @Request() req: any,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.svc.salesSummary(req.user.restaurantId, from, to);
  }

  @Get('top-items')
  topItems(@Request() req: any, @Query('limit') limit?: string) {
    return this.svc.topItems(req.user.restaurantId, limit ? +limit : 10);
  }

  @Get('sales-by-hour')
  salesByHour(@Request() req: any) {
    return this.svc.salesByHour(req.user.restaurantId);
  }
}
