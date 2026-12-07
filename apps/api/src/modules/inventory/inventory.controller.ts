import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { InventoryService } from './inventory.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('inventory')
@ApiBearerAuth()
@Controller('inventory')
@UseGuards(JwtAuthGuard)
export class InventoryController {
  constructor(private svc: InventoryService) {}

  @Get('ingredients')
  listIngredients(@Request() req: any) {
    return this.svc.listIngredients(req.user.restaurantId);
  }

  @Post('ingredients')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createIngredient(@Request() req: any, @Body() body: any) {
    return this.svc.createIngredient(req.user.restaurantId, body);
  }

  @Patch('ingredients/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  updateIngredient(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.svc.updateIngredient(req.user.restaurantId, id, body);
  }

  @Delete('ingredients/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  removeIngredient(@Request() req: any, @Param('id') id: string) {
    return this.svc.removeIngredient(req.user.restaurantId, id);
  }

  @Post('ingredients/:id/adjust')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  adjust(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    return this.svc.adjustStock(
      req.user.restaurantId,
      id,
      body.quantity,
      body.type,
      body.reason,
    );
  }

  @Get('suppliers')
  listSuppliers(@Request() req: any) {
    return this.svc.listSuppliers(req.user.restaurantId);
  }

  @Post('suppliers')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createSupplier(@Request() req: any, @Body() body: any) {
    return this.svc.createSupplier(req.user.restaurantId, body);
  }

  @Get('purchase-orders')
  listPOs(@Request() req: any) {
    return this.svc.listPOs(req.user.restaurantId);
  }

  @Post('purchase-orders')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createPO(@Request() req: any, @Body() body: any) {
    return this.svc.createPO(req.user.restaurantId, body);
  }

  @Post('purchase-orders/:id/receive')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  receivePO(@Request() req: any, @Param('id') id: string) {
    return this.svc.receivePO(req.user.restaurantId, id);
  }

  @Get('recipes')
  listRecipes(@Request() req: any, @Query('menuItemId') menuItemId?: string) {
    return this.svc.listRecipes(req.user.restaurantId, menuItemId);
  }

  @Post('recipes')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createRecipe(@Request() req: any, @Body() body: any) {
    return this.svc.createRecipe(req.user.restaurantId, body);
  }
}
