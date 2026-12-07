import { Controller, Get, Query, Res, UseGuards, Request } from '@nestjs/common';
import type { Response } from 'express';
import { ReportsService } from './reports.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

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
  topItems(
    @Request() req: any,
    @Query('limit') limit?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.svc.topItems(req.user.restaurantId, limit ? +limit : 10, from, to);
  }

  @Get('sales-by-hour')
  salesByHour(@Request() req: any, @Query('from') from?: string, @Query('to') to?: string) {
    return this.svc.salesByHour(req.user.restaurantId, from, to);
  }

  @Get('export/orders.csv')
  @ApiOperation({ summary: 'Download an order-level CSV export (max 10,000 rows)' })
  async exportOrders(
    @Request() req: any,
    @Res({ passthrough: true }) res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const csv = await this.svc.ordersCsv(req.user.restaurantId, from, to);
    const day = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="orders-${day}.csv"`);
    return csv;
  }

  @Get('export/sales.pdf')
  @ApiOperation({ summary: 'Download a sales summary PDF' })
  async exportSalesPdf(
    @Request() req: any,
    @Res({ passthrough: true }) res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const pdf = await this.svc.buildSalesPdf(req.user.restaurantId, from, to);
    const day = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="sales-${day}.pdf"`);
    res.setHeader('Content-Length', String(pdf.length));
    return pdf;
  }
}
