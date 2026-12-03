import { Controller, Get, Param, Patch, Delete, Body, UseGuards, Request } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private svc: UsersService) {}

  @Get()
  @Roles('ADMIN', 'MANAGER')
  list(@Request() req: any) { return this.svc.findAll(req.user.restaurantId); }

  @Get(':id')
  @Roles('ADMIN', 'MANAGER')
  get(@Request() req: any, @Param('id') id: string) { return this.svc.findOne(req.user.restaurantId, id); }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(@Request() req: any, @Param('id') id: string, @Body() body: any) { return this.svc.update(req.user.restaurantId, id, body); }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Request() req: any, @Param('id') id: string) { return this.svc.remove(req.user.restaurantId, id); }
}
