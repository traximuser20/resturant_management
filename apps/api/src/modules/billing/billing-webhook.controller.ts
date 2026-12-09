import { Controller, Post, Req, Headers, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { BillingService } from './billing.service.js';
// Default import: named `{ Stripe }` is type-only under stripe's CJS typings
// (see billing.module.ts), which breaks decorated-signature metadata checks.
import Stripe from 'stripe';

/**
 * Stripe webhook receiver. Intentionally has **no** JwtAuthGuard: Stripe calls
 * this endpoint server-to-server. Security is enforced by the `Stripe-Signature`
 * header verification performed here (`stripe.webhooks.constructEvent`).
 */
@ApiTags('billing')
@Controller('billing/webhooks')
export class BillingWebhookController {
  constructor(
    private readonly svc: BillingService,
    private readonly stripe: Stripe,
  ) {}

  @Post('stripe')
  @HttpCode(200)
  @ApiOperation({ summary: 'Stripe webhook — signature verified via Stripe-Signature header' })
  async handleStripeWebhook(
    @Req() req: any,
    @Headers('stripe-signature') signature: string,
  ) {
    const secret = process.env.STRIPE_WEBHOOK_SECRET || '';
    const rawBody = (req as any).rawBody as Buffer;
    const event = this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    return this.svc.handleWebhook(event);
  }
}
