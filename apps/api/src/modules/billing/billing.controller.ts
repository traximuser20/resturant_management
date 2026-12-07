import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { BillingService } from './billing.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';

@ApiTags('billing')
@ApiBearerAuth()
@Controller('billing')
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(private svc: BillingService) {}

  @Get('invoices')
  invoices(@Request() req: any) {
    return this.svc.listInvoices(req.user.restaurantId);
  }

  @Post('invoices')
  createInvoice(@Request() req: any, @Body() body: any) {
    return this.svc.createInvoice(req.user.restaurantId, body);
  }

  @Get('invoices/:id')
  invoice(@Request() req: any, @Param('id') id: string) {
    return this.svc.findOne(req.user.restaurantId, id);
  }

  @Post('invoices/:id/payments')
  addPayment(@Request() req: any, @Param('id') id: string, @Body() body: any) {
    return this.svc.addPayment(req.user.restaurantId, id, body);
  }

  @Post('invoices/:id/payments/intent')
  createPaymentIntent(@Request() req: any, @Param('id') id: string) {
    return this.svc.createPaymentIntent(req.user.restaurantId, id);
  }

  @Get('discounts')
  discounts(@Request() req: any) {
    return this.svc.listDiscounts(req.user.restaurantId);
  }

  @Post('discounts')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createDiscount(@Request() req: any, @Body() body: any) {
    return this.svc.createDiscount(req.user.restaurantId, body);
  }

  @Get('coupons')
  coupons(@Request() req: any) {
    return this.svc.listCoupons(req.user.restaurantId);
  }

  @Post('coupons')
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'MANAGER')
  createCoupon(@Request() req: any, @Body() body: any) {
    return this.svc.createCoupon(req.user.restaurantId, body);
  }

  @Post('coupons/validate')
  validateCoupon(@Request() req: any, @Body('code') code: string) {
    return this.svc.validateCoupon(req.user.restaurantId, code);
  }
}
