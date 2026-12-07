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
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/order.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private svc: OrdersService) {}

  @Post()
  create(@Request() req: any, @Body() body: CreateOrderDto) {
    return this.svc.create(req.user.restaurantId, body);
  }

  @Get()
  list(
    @Request() req: any,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.svc.list(
      req.user.restaurantId,
      status,
      page ? +page : 1,
      limit ? +limit : 20,
    );
  }

  @Get(':id')
  get(@Request() req: any, @Param('id') id: string) {
    return this.svc.findOne(req.user.restaurantId, id);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER', 'WAITER', 'CHEF', 'CASHIER')
  status(
    @Request() req: any,
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.svc.updateStatus(req.user.restaurantId, id, status);
  }

  @Post(':id/items')
  addItem(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    return this.svc.addItem(req.user.restaurantId, id, body);
  }

  @Post(':id/notes')
  @ApiOperation({ summary: 'Add an order note (e.g. kitchen instruction)' })
  @ApiResponse({ status: 201, description: 'Order note created' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  addNote(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.svc.addNote(req.user.restaurantId, id, body.content);
  }

  @Delete(':id/items/:itemId')
  removeItem(
    @Request() req: any,
    @Param('id') id: string,
    @Param('itemId') itemId: string,
  ) {
    return this.svc.removeItem(req.user.restaurantId, id, itemId);
  }
}
