import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { MenuService } from './menu.service';
import { CreateCategoryDto, CreateMenuItemDto } from './dto/menu.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('menu')
@ApiBearerAuth()
@Controller('menu')
@UseGuards(JwtAuthGuard)
export class MenuController {
  constructor(private svc: MenuService) {}

  @Get('categories')
  categories(@Request() req: any) { return this.svc.listCategories(req.user.restaurantId); }

  @Post('categories')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createCategory(@Request() req: any, @Body() body: CreateCategoryDto) { return this.svc.createCategory(req.user.restaurantId, body); }

  @Patch('categories/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  updateCategory(@Request() req: any, @Param('id') id: string, @Body() body: any) { return this.svc.updateCategory(req.user.restaurantId, id, body); }

  @Delete('categories/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  deleteCategory(@Request() req: any, @Param('id') id: string) { return this.svc.deleteCategory(req.user.restaurantId, id); }

  @Get('items')
  items(@Request() req: any, @Query('categoryId') categoryId?: string) { return this.svc.listItems(req.user.restaurantId, categoryId); }

  @Post('items')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createItem(@Request() req: any, @Body() body: CreateMenuItemDto) { return this.svc.createItem(req.user.restaurantId, body); }

  @Patch('items/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  updateItem(@Request() req: any, @Param('id') id: string, @Body() body: any) { return this.svc.updateItem(req.user.restaurantId, id, body); }

  @Delete('items/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  deleteItem(@Request() req: any, @Param('id') id: string) { return this.svc.deleteItem(req.user.restaurantId, id); }

  @Patch('items/:id/availability')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  toggle(@Request() req: any, @Param('id') id: string, @Body('isAvailable') isAvailable: boolean) { return this.svc.toggleAvailability(req.user.restaurantId, id, isAvailable); }
}
