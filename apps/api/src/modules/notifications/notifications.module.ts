import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { NotificationsService } from './notifications.service.js';
import { NotificationsProcessor } from './notifications.processor.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsEmailService } from './notifications-email.service.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: { url: config.get<string>('REDIS_URL') || 'redis://localhost:6379' },
      }),
    }),
    BullModule.registerQueue({ name: 'notifications' }),
    PrismaModule,
    AuthModule,
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsProcessor, NotificationsEmailService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
