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
import { StaffService } from './staff.service.js';
import {
  ClockInDto,
  CreatePayrollDto,
  CreateShiftDto,
  UpdateShiftDto,
} from './dto/staff.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@ApiTags('staff')
@ApiBearerAuth()
@Controller('staff')
@UseGuards(JwtAuthGuard)
export class StaffController {
  constructor(private svc: StaffService) {}

  @Get('shifts')
  shifts(@Request() req: any) {
    return this.svc.listShifts(req.user.restaurantId);
  }

  @Post('shifts')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createShift(@Request() req: any, @Body() body: CreateShiftDto) {
    return this.svc.createShift(req.user.restaurantId, body);
  }

  @Patch('shifts/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  updateShift(@Request() req: any, @Param('id') id: string, @Body() body: UpdateShiftDto) {
    return this.svc.updateShift(req.user.restaurantId, id, body);
  }

  @Get('attendance')
  attendance(@Request() req: any) {
    return this.svc.listAttendance(req.user.restaurantId);
  }

  @Post('attendance/clock-in')
  clockIn(@Request() req: any, @Body() body: ClockInDto) {
    return this.svc.clockIn(req.user.restaurantId, req.user.userId, body?.shiftId);
  }

  @Post('attendance/:id/clock-out')
  clockOut(@Request() req: any, @Param('id') id: string) {
    return this.svc.clockOut(req.user.restaurantId, id);
  }

  @Get('payroll')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  payroll(@Request() req: any) {
    return this.svc.listPayroll(req.user.restaurantId);
  }

  @Post('payroll')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createPayroll(@Request() req: any, @Body() body: CreatePayrollDto) {
    return this.svc.createPayroll(req.user.restaurantId, body);
  }

  @Get('metrics')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Per-staff orders, revenue and hours' })
  metrics(@Request() req: any, @Query('from') from?: string, @Query('to') to?: string) {
    return this.svc.metrics(req.user.restaurantId, from, to);
  }
}
