import {
  Controller,
  Get,
  Param,
  Patch,
  Delete,
  Body,
  HttpCode,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private svc: UsersService) {}

  @Get()
  @Roles('ADMIN', 'MANAGER')
  list(@Request() req: any) {
    return this.svc.findAll(req.user.restaurantId);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get the current staff member profile' })
  getMe(@Request() req: any) {
    return this.svc.me(req.user);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @ApiOperation({ summary: 'Update the current staff member profile' })
  updateMe(@Request() req: any, @Body() body: UpdateProfileDto) {
    return this.svc.updateMe(req.user, body);
  }

  @Patch('me/password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @ApiOperation({ summary: 'Change the current staff member password' })
  changePassword(@Request() req: any, @Body() body: ChangePasswordDto) {
    return this.svc.changePassword(req.user, body);
  }

  @Get(':id')
  @Roles('ADMIN', 'MANAGER')
  get(@Request() req: any, @Param('id') id: string) {
    return this.svc.findOne(req.user.restaurantId, id);
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    return this.svc.update(req.user.restaurantId, id, body);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Request() req: any, @Param('id') id: string) {
    return this.svc.remove(req.user.restaurantId, id);
  }
}
