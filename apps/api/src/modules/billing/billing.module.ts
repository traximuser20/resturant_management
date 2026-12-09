import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
// Default import (not `import { Stripe }`): stripe's CJS typings `export =` a
// constructor whose `Stripe` member is type-only, so a named import fails with
// TS2693 under the CommonJS resolution Vercel's function type-check uses.
import Stripe from 'stripe';
import { BillingService } from './billing.service.js';
import { BillingController } from './billing.controller.js';
import { BillingWebhookController } from './billing-webhook.controller.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuditModule } from '../../common/audit/audit.module.js';

@Module({
  imports: [PrismaModule, AuthModule, AuditModule],
  controllers: [BillingController, BillingWebhookController],
  providers: [
    BillingService,
    {
      provide: Stripe,
      // `inject` was missing, so the factory ran with `config === undefined`
      // and crashed every e2e boot. The placeholder key keeps the app bootable
      // when Stripe is not configured (CI, local e2e); real calls fail loudly
      // at request time instead.
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new Stripe(config.get<string>('STRIPE_SECRET_KEY') || 'sk_test_placeholder'),
    },
  ],
})
export class BillingModule {}
