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
import { CreateTableDto } from './dto/table.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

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

  @Post('merge')
  merge(@Request() req: any, @Body() body: any) {
    return this.svc.merge(req.user.restaurantId, body.tableAId, body.tableBId);
  }
}
