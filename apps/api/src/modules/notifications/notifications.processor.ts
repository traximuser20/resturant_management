import { Logger, OnModuleDestroy } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  NotificationsService,
  type NotificationJobData,
} from './notifications.service.js';
import { NotificationsEmailService } from './notifications-email.service.js';
import { renderNotificationTemplate } from './notification-templates.js';

@Processor('notifications')
export class NotificationsProcessor extends WorkerHost implements OnModuleDestroy {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly emailService: NotificationsEmailService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async handleSend(job: Job<NotificationJobData>, _token?: string): Promise<void> {
    const data = job.data;
    await this.notificationsService.create(data.restaurantId, {
      type: data.type,
      title: data.title,
      body: data.body,
    });
    const { subject, html, text } = renderNotificationTemplate(data.type, data);
    await this.emailService.send({ to: data.to, subject, html, text });
  }

  async process(job: Job<NotificationJobData>, _token?: string): Promise<any> {
    return this.handleSend(job);
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker.close();
  }
}
