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
import { TablesService } from './tables.service.js';
import { CreateTableDto, MergeTablesDto } from './dto/table.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('tables')
@ApiBearerAuth()
@Controller('tables')
@UseGuards(JwtAuthGuard)
export class TablesController {
  constructor(private svc: TablesService) {}

  @Get()
  list(@Request() req: any) {
    return this.svc.list(req.user.restaurantId);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  create(@Request() req: any, @Body() body: CreateTableDto) {
    return this.svc.create(req.user.restaurantId, body);
  }

  @Get('merges')
  @ApiOperation({ summary: 'List active table merges' })
  listMerges(@Request() req: any) {
    return this.svc.listMerges(req.user.restaurantId);
  }

  @Post('merge')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Merge two tables' })
  @ApiResponse({ status: 409, description: 'Tables are already merged' })
  merge(@Request() req: any, @Body() body: MergeTablesDto) {
    return this.svc.merge(req.user.restaurantId, body.tableAId, body.tableBId);
  }

  @Post('merges/:id/split')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Split an active table merge' })
  split(@Request() req: any, @Param('id') id: string) {
    return this.svc.split(req.user.restaurantId, id);
  }

  @Post(':id/qr')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  @ApiOperation({ summary: 'Generate the table QR ordering code' })
  @ApiResponse({ status: 201, description: 'QR token, ordering URL and PNG data URL' })
  createQr(@Request() req: any, @Param('id') id: string) {
    return this.svc.createQr(req.user.restaurantId, id);
  }

  @Patch(':id')
  update(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    return this.svc.update(req.user.restaurantId, id, body);
  }

  @Patch(':id/status')
  status(
    @Request() req: any,
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.svc.setStatus(req.user.restaurantId, id, status);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  remove(@Request() req: any, @Param('id') id: string) {
    return this.svc.remove(req.user.restaurantId, id);
  }
}
