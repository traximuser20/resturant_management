import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { TablesService } from './tables.service.js';
import { CreatePublicOrderDto } from './dto/table.dto.js';

/**
 * Unauthenticated endpoints for table QR ordering. The opaque token stored on
 * the table is the only credential, so every lookup is scoped by that token.
 */
@ApiTags('public')
@Controller('public/tables')
export class PublicTablesController {
  constructor(private svc: TablesService) {}

  @Get(':token')
  @ApiOperation({ summary: 'Menu for the restaurant that owns the QR token' })
  @ApiResponse({ status: 404, description: 'Unknown or inactive QR token' })
  menu(@Param('token') token: string) {
    return this.svc.getPublicMenu(token);
  }

  @Post(':token/orders')
  @ApiOperation({ summary: 'Place a dine-in order from a table QR code' })
  @ApiResponse({ status: 201, description: 'Order created' })
  @ApiResponse({ status: 400, description: 'Missing or unavailable menu items' })
  @ApiResponse({ status: 404, description: 'Unknown or inactive QR token' })
  createOrder(@Param('token') token: string, @Body() body: CreatePublicOrderDto) {
    return this.svc.createPublicOrder(token, body);
  }
}
