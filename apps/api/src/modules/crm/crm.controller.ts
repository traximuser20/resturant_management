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
import { CrmService } from './crm.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';

@ApiTags('crm')
@ApiBearerAuth()
@Controller('crm')
@UseGuards(JwtAuthGuard)
export class CrmController {
  constructor(private svc: CrmService) {}

  @Get('customers')
  customers(@Request() req: any) {
    return this.svc.listCustomers(req.user.restaurantId);
  }

  @Post('customers')
  createCustomer(@Request() req: any, @Body() body: any) {
    return this.svc.createCustomer(req.user.restaurantId, body);
  }

  @Get('customers/:id')
  customer(@Request() req: any, @Param('id') id: string) {
    return this.svc.findOne(req.user.restaurantId, id);
  }

  @Patch('customers/:id')
  updateCustomer(
    @Request() req: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.svc.update(req.user.restaurantId, id, body);
  }

  @Delete('customers/:id')
  removeCustomer(@Request() req: any, @Param('id') id: string) {
    return this.svc.remove(req.user.restaurantId, id);
  }

  @Get('customers/:id/orders')
  orderHistory(@Request() req: any, @Param('id') id: string) {
    return this.svc.orderHistory(req.user.restaurantId, id);
  }

  @Post('customers/:id/loyalty')
  accrue(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    return this.svc.accrueLoyalty(
      req.user.restaurantId,
      id,
      body.points,
      body.reason,
    );
  }

  @Get('reviews')
  reviews(@Request() req: any) {
    return this.svc.listReviews(req.user.restaurantId);
  }

  @Post('reviews')
  createReview(@Request() req: any, @Body() body: any) {
    return this.svc.createReview(req.user.restaurantId, body);
  }
}
